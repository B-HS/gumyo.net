import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const SECRET = 'cron-secret'
const pending: Promise<unknown>[] = []
const after = mock((task: () => Promise<unknown>) => void pending.push(task()))
const runPendingTripAiJobs = mock(async () => ({ attempted: 0, completed: 0 }))
const pruneExpiredIdempotency = mock(async () => ({ abandoned: 0, completed: 0 }))
const purgeOrphanedUploads = mock(async () => ({ scanned: 0 }))
const tasks = [runPendingTripAiJobs, pruneExpiredIdempotency, purgeOrphanedUploads]

const nextServer = await import('next/server')
void mock.module('next/server', () => ({ ...nextServer, after }))
void mock.module('@entities/trip/ai/ai-job.runner', () => ({ runPendingTripAiJobs }))
void mock.module('@entities/trip/developer-api/idempotency', () => ({ pruneExpiredIdempotency }))
void mock.module('@entities/trip/upload/upload-purge.repository', () => ({ purgeOrphanedUploads }))
void mock.module('@shared/trip/server/env', () => ({ getEnv: () => ({ CRON_SECRET: SECRET }) }))

const { GET } = await import('@app/sites/trip/api/cron/ai-dispatch/route')

const logError = spyOn(console, 'error').mockImplementation(() => {})
const callCron = (secret: string) => GET(new Request('http://trip.test/api/cron/ai-dispatch', { headers: { authorization: `Bearer ${secret}` } }))

beforeEach(() => {
    pending.length = 0
    for (const fake of [after, logError, ...tasks]) fake.mockClear()
})
afterAll(() => logError.mockRestore())

test('비밀 값이 틀리면 아무것도 시작하지 않는다', () => {
    expect(callCron('wrong').status).toBe(401)
    expect(after).not.toHaveBeenCalled()
})

test('실행이 끝나기를 기다리지 않고 답한다', () => {
    runPendingTripAiJobs.mockReturnValueOnce(new Promise(() => {}))

    expect(callCron(SECRET).status).toBe(200)
    for (const task of tasks) expect(task).toHaveBeenCalledTimes(1)
})

test('작업 하나가 실패해도 나머지는 끝난다', async () => {
    pruneExpiredIdempotency.mockRejectedValueOnce(new Error('down'))
    callCron(SECRET)

    await Promise.all(pending)
    expect(logError).toHaveBeenCalledTimes(1)
    expect(purgeOrphanedUploads).toHaveBeenCalledTimes(1)
})
