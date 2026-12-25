import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { tripAiDispatch, tripAiJob, tripAiProposal } from '@shared/trip/server/db/schema/ai'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const JOB_ID = 'job'
const MINUTE_MS = 60_000
const SECRET_TEXT = 'Failed query: insert secret'

const db = createFakeTripDb()
const input = {
    kind: 'question',
    conversationId: 'conversation',
    userId: 'user',
    tripId: 'trip',
    provider: 'openai',
    model: 'some-model',
    reasoningEffort: null,
    question: '첫 질문',
    history: [{ role: 'user', content: '앞선 말' }],
}
const findAiJobInput = mock(async () => input)
const addAiUsage = mock(async () => {})
const saveAiAnswer = mock(async () => {})
const assertTripAccess = mock(async () => 'viewer')
const actualProvider = await import('@entities/trip/ai/ai.provider')
const { createAiError } = actualProvider
const generateProviderText = mock<(request: { prompt: string }) => Promise<{ text: string; inputTokens: number; outputTokens: number }>>(
    async () => ({
        text: '답',
        inputTokens: 3,
        outputTokens: 4,
    }),
)
const readAiTripContext = mock(async () => ({ base: { revision: 3, updatedAt: '2026-01-01T00:00:00.000Z' }, context: { title: '여행' } }))

void mock.module('@shared/trip/server/db/client', () => ({ getDb: db.getDb }))
void mock.module('@entities/trip/trip/trip.access', () => ({ assertTripAccess, getTripDetailForUser: async () => null }))
void mock.module('@entities/trip/ai/ai.provider', () => ({ ...actualProvider, generateProviderText }))
void mock.module('@entities/trip/ai/ai-key.repository', () => ({ getAiKeySecret: async () => 'secret', listAiModels: async () => [] }))
void mock.module('@entities/trip/ai/ai-conversation.repository', () => ({ findAiJobInput, addAiUsage, saveAiAnswer }))
const actualProposal = await import('@entities/trip/ai/ai-proposal.repository')
void mock.module('@entities/trip/ai/ai-proposal.repository', () => ({ ...actualProposal, readAiTripContext }))

const { retryTripAiJob, runTripAiJob } = await import('@entities/trip/ai/ai-job.runner')

const logError = spyOn(console, 'error').mockImplementation(() => {})
const fromNow = (ms: number) => new Date(Date.now() + ms)
const storeJob = (dispatch: Record<string, unknown> = {}, job: Record<string, unknown> = {}) => {
    db.store(tripAiDispatch, [
        { jobId: JOB_ID, status: 'queued', attempts: 0, leaseId: null, leaseExpiresAt: null, nextAttemptAt: null, ...dispatch },
    ])
    db.store(tripAiJob, [{ id: JOB_ID, status: 'queued', error: null, leaseId: null, leaseExpiresAt: null, userId: 'user', tripId: 'trip', ...job }])
}
const readDispatch = () => db.read(tripAiDispatch)[0]
const readJob = () => db.read(tripAiJob)[0]

beforeEach(() => {
    storeJob()
    db.store(tripAiProposal, [])
    for (const fake of [addAiUsage, saveAiAnswer, generateProviderText, logError]) fake.mockClear()
})
afterAll(() => logError.mockRestore())

test('질문 하나에 답하고 작업과 대기열을 함께 닫는다', async () => {
    expect(await runTripAiJob(JOB_ID)).toBe('done')
    expect(readJob()).toMatchObject({ status: 'done', attempts: 1, leaseId: null })
    expect(readDispatch()).toMatchObject({ status: 'sent', attempts: 1, leaseId: null })
    expect(saveAiAnswer).toHaveBeenCalledTimes(1)
    expect(addAiUsage).toHaveBeenCalledTimes(1)

    const prompt = generateProviderText.mock.calls[0]?.[0].prompt
    expect(prompt).toContain('user: 앞선 말')
    expect(prompt).toEndWith('User request: 첫 질문')
})

describe('실행하지 않는 작업', () => {
    test.each([
        ['다른 실행이 잡고 있다', { status: 'sending', attempts: 1, leaseExpiresAt: fromNow(MINUTE_MS) }],
        ['다시 실행할 때가 아니다', { status: 'failed', attempts: 1, nextAttemptAt: fromNow(MINUTE_MS) }],
        ['완전히 실패했다', { status: 'failed', attempts: 1 }],
        ['시도를 모두 썼다', { status: 'sending', attempts: 4, leaseExpiresAt: fromNow(-MINUTE_MS) }],
    ])('%s', async (_, dispatch) => {
        storeJob(dispatch)

        expect(await runTripAiJob(JOB_ID)).toBe('busy')
        expect(generateProviderText).not.toHaveBeenCalled()
        expect(readDispatch()).toMatchObject(dispatch)
    })

    test('작업의 임대가 살아 있으면 대기열을 닫지 않는다', async () => {
        storeJob({}, { status: 'running', leaseExpiresAt: fromNow(MINUTE_MS) })

        expect(await runTripAiJob(JOB_ID)).toBe('busy')
        expect(readDispatch()).toMatchObject({ status: 'queued' })
    })

    test('이미 끝난 작업은 대기열만 닫는다', async () => {
        storeJob({}, { status: 'done' })

        expect(await runTripAiJob(JOB_ID)).toBe('done')
        expect(readDispatch()).toMatchObject({ status: 'sent' })
        expect(generateProviderText).not.toHaveBeenCalled()
    })
})

test('끊긴 실행은 임대가 끝난 뒤 다시 실행한다', async () => {
    const leaseExpiresAt = fromNow(-1)
    storeJob({ status: 'sending', attempts: 1, leaseId: 'old', leaseExpiresAt }, { status: 'running', leaseId: 'old', leaseExpiresAt })

    expect(await runTripAiJob(JOB_ID)).toBe('done')
    expect(readDispatch()).toMatchObject({ status: 'sent', attempts: 2 })
})

test('답을 기다리는 사이 임대를 잃으면 아무것도 저장하지 않는다', async () => {
    generateProviderText.mockImplementationOnce(async () => {
        storeJob({ status: 'sending', attempts: 2, leaseId: 'other', leaseExpiresAt: fromNow(MINUTE_MS) }, { status: 'running', leaseId: 'other' })
        return { text: '늦은 답', inputTokens: 1, outputTokens: 1 }
    })

    expect(await runTripAiJob(JOB_ID)).toBe('busy')
    expect(saveAiAnswer).not.toHaveBeenCalled()
    expect(addAiUsage).not.toHaveBeenCalled()
    expect(readJob()).toMatchObject({ status: 'running', leaseId: 'other' })
})

describe('실패', () => {
    test('세 번째까지는 60초 뒤로 미루고 네 번째에 그만둔다', async () => {
        generateProviderText.mockRejectedValueOnce(createAiError('AI_PROVIDER_UNAVAILABLE'))
        storeJob({ attempts: 2 })
        expect(await runTripAiJob(JOB_ID)).toBe('failed')
        expect(readJob()).toMatchObject({ status: 'queued', error: null })
        const nextAttemptAt = readDispatch()?.nextAttemptAt
        expect(nextAttemptAt instanceof Date && Math.round((nextAttemptAt.getTime() - Date.now()) / 1000)).toBe(60)

        generateProviderText.mockRejectedValueOnce(createAiError('AI_PROVIDER_UNAVAILABLE'))
        storeJob({ attempts: 3 })
        expect(await runTripAiJob(JOB_ID)).toBe('failed')
        expect(readJob()).toMatchObject({ status: 'failed', error: 'AI_PROVIDER_UNAVAILABLE' })
        expect(readDispatch()).toMatchObject({ status: 'failed', attempts: 4, nextAttemptAt: null })
    })

    test.each(['AI_KEY_REJECTED', 'AI_MODEL_NOT_FOUND', 'AI_KEY_REQUIRED'] as const)('%s 는 다시 실행하지 않는다', async (code) => {
        generateProviderText.mockRejectedValueOnce(createAiError(code))

        await runTripAiJob(JOB_ID)
        expect(readJob()).toMatchObject({ status: 'failed', error: code })
        expect(readDispatch()).toMatchObject({ status: 'failed', nextAttemptAt: null })
    })

    test('여행에서 빠진 사용자의 작업은 바로 끝난다', async () => {
        readAiTripContext.mockRejectedValueOnce(new ApiError('NOT_FOUND', 'error.tripNotFound'))

        await runTripAiJob(JOB_ID)
        expect(readJob()).toMatchObject({ status: 'failed', error: 'AI_JOB_FAILED' })
        expect(generateProviderText).not.toHaveBeenCalled()
    })

    test('오류의 원문은 저장하지 않는다', async () => {
        storeJob({ attempts: 3 })
        generateProviderText.mockRejectedValueOnce(new Error(SECRET_TEXT))

        await runTripAiJob(JOB_ID)
        expect(JSON.stringify([readJob(), readDispatch()])).not.toContain(SECRET_TEXT)
        expect(readJob()).toMatchObject({ status: 'failed', error: 'AI_JOB_FAILED' })
    })

    test('읽을 수 없는 제안은 사용량을 남기고 한 번만 더 실행한다', async () => {
        findAiJobInput.mockResolvedValueOnce({ ...input, kind: 'proposal' }).mockResolvedValueOnce({ ...input, kind: 'proposal' })

        await runTripAiJob(JOB_ID)
        expect(addAiUsage).toHaveBeenCalledTimes(1)
        expect(saveAiAnswer).not.toHaveBeenCalled()
        expect(readJob()).toMatchObject({ status: 'queued' })

        storeJob({ attempts: 1 })
        await runTripAiJob(JOB_ID)
        expect(readJob()).toMatchObject({ status: 'failed', error: 'AI_PROPOSAL_UNREADABLE' })
    })
})

test('제안은 문맥을 읽은 때의 revision 과 함께 저장한다', async () => {
    findAiJobInput.mockResolvedValueOnce({ ...input, kind: 'proposal' })
    generateProviderText.mockResolvedValueOnce({
        text: '{"changes":[{"operation":"delete","dayIndex":0,"itemId":"item"}]}',
        inputTokens: 1,
        outputTokens: 1,
    })

    expect(await runTripAiJob(JOB_ID)).toBe('done')
    expect(db.read(tripAiProposal)).toMatchObject([{ jobId: JOB_ID, tripId: 'trip', baseTripRevision: 3 }])
})

test('한꺼번에 두 개까지만 실행하고 넘은 작업은 대기열에 둔다', async () => {
    const { promise, resolve } = Promise.withResolvers<{ text: string; inputTokens: number; outputTokens: number }>()
    generateProviderText.mockReturnValueOnce(promise).mockReturnValueOnce(promise)
    const ids = ['a', 'b', 'c']
    db.store(
        tripAiDispatch,
        ids.map((jobId) => ({ jobId, status: 'queued', attempts: 0 })),
    )
    db.store(
        tripAiJob,
        ids.map((id) => ({ id, status: 'queued' })),
    )
    const running = [runTripAiJob('a'), runTripAiJob('b')]

    expect(await runTripAiJob('c')).toBe('busy')
    resolve({ text: '답', inputTokens: 0, outputTokens: 0 })
    expect(await Promise.all(running)).toEqual(['done', 'done'])
    expect(await runTripAiJob('c')).toBe('done')
})

describe('다시 보내기', () => {
    test('실패한 작업을 처음부터 다시 줄 세운다', async () => {
        storeJob({ status: 'failed', attempts: 4 }, { status: 'failed', error: 'AI_JOB_FAILED' })

        await retryTripAiJob('user', JOB_ID)
        expect(readJob()).toMatchObject({ status: 'queued', error: null })
        expect(readDispatch()).toMatchObject({ status: 'queued', attempts: 0 })
    })

    test('끝나지 않은 작업은 건드리지 않는다', async () => {
        storeJob({ status: 'failed', attempts: 2, nextAttemptAt: fromNow(MINUTE_MS) })

        await retryTripAiJob('user', JOB_ID)
        expect(readDispatch()).toMatchObject({ status: 'failed', attempts: 2 })
    })

    test('남의 작업과 빠진 여행의 작업은 거절한다', async () => {
        storeJob({ status: 'failed', attempts: 4 }, { status: 'failed' })
        await expect(retryTripAiJob('other', JOB_ID)).rejects.toMatchObject({ code: 'NOT_FOUND' })

        assertTripAccess.mockRejectedValueOnce(new ApiError('FORBIDDEN'))
        await expect(retryTripAiJob('user', JOB_ID)).rejects.toMatchObject({ code: 'FORBIDDEN' })
        expect(readJob()).toMatchObject({ status: 'failed' })
    })
})

test('종료 신호를 받으면 새 작업을 시작하지 않는다', async () => {
    const store: typeof globalThis & { tripAiRunner?: unknown } = globalThis
    process.emit('SIGTERM')

    expect(await runTripAiJob(JOB_ID)).toBe('busy')
    expect(readDispatch()).toMatchObject({ status: 'queued', attempts: 0 })
    store.tripAiRunner = undefined
})
