import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { MailboxHistoryBatch } from '@entities/mailbox/mailbox-sync.schema'
import { useMailboxHistoricalSync } from '@entities/mailbox/use-mailbox-historical-sync'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxSyncStatus } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type Answer = () => Response | Promise<Response>

const HISTORY_PATH = '/api/mail/sync/historical'
const SYNC_PATH = '/api/mail/sync'

let nextAccountId = 1000
let answers: Answer[] = []
let answerNewMessages: Answer
let historicalSync: { status: 'running' | 'paused' | 'error'; totalEstimate: number; syncedCount: number } | null = null
let calls: ReturnType<typeof stubHub> = []

const createAccountId = () => {
    nextAccountId += 1
    return nextAccountId
}

const createBatch = (changes: Partial<MailboxHistoryBatch> = {}): Answer => {
    const batch = { synced: 0, totalEstimate: 0, syncedSoFar: 0, cursor: null, hasMore: false, folderId: 1, sessionId: 1, ...changes }
    return () => createDataResponse(batch)
}

const answerWith = (...next: Answer[]) => {
    answers = [...answers, ...next]
}

const holdAnswer = () => {
    const { promise, resolve } = Promise.withResolvers<Response>()
    answerWith(() => promise)
    return async (answer: Answer) => resolve(await answer())
}

const listBodies = (path: string) => calls.filter((call) => call.path === path).map(({ body }) => body)

const renderSync = (accountId: number | undefined, queryClient = new QueryClient()) =>
    renderHook((id) => useMailboxHistoricalSync(id), { initialProps: accountId, wrapper: createQueryWrapper(queryClient) })

beforeEach(() => {
    answers = []
    historicalSync = null
    answerNewMessages = () => createDataResponse({ added: 0, updated: 0, deleted: 0, durationMs: 1, isSkipped: false })
    calls = stubHub(({ path }) => {
        if (path === SYNC_PATH) return answerNewMessages()
        if (path !== HISTORY_PATH) return createDataResponse(createMailboxSyncStatus({ historicalSync }))
        const [answer, ...rest] = answers
        answers = rest
        return answer?.() ?? createErrorResponse(500, 'UNEXPECTED', '준비하지 않은 요청')
    })
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('지난 메일 받기', () => {
    test('처음에는 쉬고 있고, 계정이 없으면 시작하지 않는다', async () => {
        const { result } = renderSync(undefined)
        await act(() => result.current.start())

        expect(result.current).toMatchObject({ state: 'idle', progress: { synced: 0, totalEstimate: 0 }, error: null, runningAccountIds: [] })
        expect(calls).toEqual([])
    })

    test('받은 수가 그대로여도 커서가 나아가면 끝까지 받는다', async () => {
        const accountId = createAccountId()
        answerWith(
            createBatch({ hasMore: true, cursor: 'page2' }),
            createBatch({ hasMore: true, cursor: 'page3' }),
            createBatch({ syncedSoFar: 250, totalEstimate: 300 }),
        )
        const { result } = renderSync(accountId)
        await act(() => result.current.start())

        expect(result.current).toMatchObject({ state: 'completed', progress: { synced: 250, totalEstimate: 300 }, error: null })
        expect(listBodies(HISTORY_PATH)).toEqual([
            { accountId },
            { accountId, folderId: 1, cursor: 'page2' },
            { accountId, folderId: 1, cursor: 'page3' },
        ])
    })

    test('커서가 나아가지 않으면 멈춘다', async () => {
        const stuck = createBatch({ hasMore: true, cursor: 'stuck' })
        answerWith(stuck, stuck)
        const { result } = renderSync(createAccountId())
        await act(() => result.current.start())

        expect(result.current).toMatchObject({ state: 'error', error: { code: 'stalled' } })
        expect(listBodies(HISTORY_PATH)).toHaveLength(2)
    })

    test('실패하면 문구를 고를 수 있게 이유를 남긴다', async () => {
        answerWith(
            () => createErrorResponse(502, 'MAIL_PROVIDER_ERROR', '메일 서버에 연결하지 못했다'),
            () => Promise.reject(new TypeError('fetch failed')),
        )
        const { result } = renderSync(createAccountId())

        await act(() => result.current.start())
        expect(result.current).toMatchObject({ state: 'error', error: { code: 'failed', reason: { message: '메일 서버에 연결하지 못했다' } } })

        await act(() => result.current.start())
        expect(result.current.error).toMatchObject({ code: 'failed', reason: { code: 'NETWORK' } })
    })

    test('받는 중에 또 시작해도 요청은 하나이고, 멈추면 다음 묶음을 받지 않는다', async () => {
        const release = holdAnswer()
        const { result } = renderSync(createAccountId())
        act(() => {
            void result.current.start()
        })
        await act(() => result.current.start())
        act(() => result.current.stop())
        await act(() => release(createBatch({ hasMore: true, cursor: 'next' })))

        await waitFor(() => expect(result.current.state).toBe('idle'))
        expect(listBodies(HISTORY_PATH)).toHaveLength(1)
    })

    test('다 받으면 새 메일을 한 번 동기화하고 계정을 다시 읽게 한다. 그 동기화가 실패해도 완료다', async () => {
        const accountId = createAccountId()
        const queryClient = new QueryClient()
        const invalidateQueries = spyOn(queryClient, 'invalidateQueries')
        answerNewMessages = () => createErrorResponse(502, 'MAIL_PROVIDER_ERROR', '실패')
        answerWith(createBatch())
        const { result } = renderSync(accountId, queryClient)
        await act(() => result.current.start())

        expect(listBodies(SYNC_PATH)).toEqual([{ accountId }])
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: QUERY_KEY.MAILBOX.ACCOUNTS })
        expect(result.current).toMatchObject({ state: 'completed', error: null })
    })
})

describe('여러 계정', () => {
    test('오류와 커서를 계정마다 따로 둔다', async () => {
        const firstId = createAccountId()
        const secondId = createAccountId()
        answerWith(
            createBatch({ hasMore: true, cursor: 'first-cursor' }),
            () => createErrorResponse(500, 'FAILED', '실패'),
            createBatch(),
            createBatch(),
        )
        const { result, rerender } = renderSync(firstId)
        await act(() => result.current.start())
        expect(result.current.state).toBe('error')

        rerender(secondId)
        expect(result.current).toMatchObject({ state: 'idle', error: null })
        await act(() => result.current.start())
        expect(listBodies(HISTORY_PATH).at(-1)).toEqual({ accountId: secondId })

        rerender(firstId)
        expect(result.current.state).toBe('error')
        await act(() => result.current.start())
        expect(listBodies(HISTORY_PATH).at(-1)).toEqual({ accountId: firstId, cursor: 'first-cursor' })
    })

    test('다른 계정이 받는 중이면 그 계정만 진행 중으로 알린다', async () => {
        const selectedId = createAccountId()
        const otherId = createAccountId()
        const release = holdAnswer()
        const { result } = renderSync(selectedId)
        act(() => {
            void result.current.startAccount(otherId)
        })
        expect(result.current).toMatchObject({ state: 'idle', runningAccountIds: [otherId] })

        await act(() => release(createBatch()))
        await waitFor(() => expect(result.current.runningAccountIds).toEqual([]))
        expect(listBodies(HISTORY_PATH)).toEqual([{ accountId: otherId }])
    })
})

describe('이어 받기', () => {
    test('떠난 화면의 묶음이 끝나기를 기다렸다가 그 커서부터 받는다', async () => {
        const accountId = createAccountId()
        const release = holdAnswer()
        const first = renderSync(accountId)
        act(() => {
            void first.result.current.start()
        })
        await waitFor(() => expect(listBodies(HISTORY_PATH)).toHaveLength(1))
        first.unmount()

        const second = renderSync(accountId)
        await act(async () => {
            void second.result.current.start()
        })
        expect(listBodies(HISTORY_PATH)).toHaveLength(1)

        answerWith(createBatch({ syncedSoFar: 20 }))
        await act(() => release(createBatch({ hasMore: true, cursor: 'resume-here' })))
        await waitFor(() => expect(second.result.current.state).toBe('completed'))
        expect(listBodies(HISTORY_PATH)).toEqual([{ accountId }, { accountId, cursor: 'resume-here' }])
    })

    test('hub 에 끝나지 않은 받기가 있으면 한 번 스스로 이어 받는다', async () => {
        const accountId = createAccountId()
        historicalSync = { status: 'paused', totalEstimate: 100, syncedCount: 40 }
        answerWith(createBatch({ syncedSoFar: 100, totalEstimate: 100 }))
        const { result } = renderSync(accountId)

        await waitFor(() => expect(result.current.state).toBe('completed'))
        await waitFor(() => expect(listBodies(SYNC_PATH)).toHaveLength(1))
        expect(listBodies(HISTORY_PATH)).toEqual([{ accountId }])
    })
})
