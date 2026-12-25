import { afterAll, afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

type Session = { user: { id: string; role: string } }

const nextCache = createFakeNextCache()
const getSession = mock<() => Promise<Session | null>>(async () => null)
mock.module('next/cache', () => nextCache.module)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const { POST } = await import('@app/sites/iidx-rank/api/cache/refresh/route')
const { getChecker } = await import('@entities/iidx-rank/checker/checker.server')
const { userRecord } = await import('@shared/iidx-rank/server/db/checker-schema')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const signIn = (id: string) => getSession.mockResolvedValue({ user: { id, role: 'user' } })
const refresh = (origin = ORIGIN) => POST(new Request(`${ORIGIN}/api/cache/refresh`, { method: 'POST', headers: { Origin: origin } }))
const readResult = async (response: Response) => {
    const body: { error?: { code: string } } = await response.json()
    return [response.status, body.error?.code]
}

beforeEach(async () => {
    nextCache.entries.clear()
    nextCache.revalidateTag.mockClear()
    signIn(USER_A)
})
afterEach(() => {
    consoleError.mockClear()
})
afterAll(close)

test('번호를 올리지 않고 바뀐 기록도 다시 읽는다', async () => {
    expect((await getChecker(USER_A)).records).toEqual([])
    await db.insert(userRecord).values([
        { userId: USER_A, chartId: `chart-${'a'.repeat(32)}`, lamp: 'HARD', updatedAt: '2026-12-01T00:00:00.000Z' },
        { userId: USER_B, chartId: `chart-${'b'.repeat(32)}`, lamp: 'EASY', updatedAt: '2026-12-01T00:00:00.000Z' },
    ])
    expect((await getChecker(USER_A)).records).toEqual([])

    expect(await (await refresh()).json()).toMatchObject({ success: true, data: { userId: USER_A, records: [{ lamp: 'HARD' }] } })
})

test('다른 출처는 403, 비로그인은 401, 세션 조회 실패는 503 이다', async () => {
    expect(await readResult(await refresh('https://evil.example'))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])

    getSession.mockResolvedValue(null)
    expect(await readResult(await refresh())).toEqual([401, 'AUTH_REQUIRED'])
    expect(consoleError).not.toHaveBeenCalled()

    getSession.mockRejectedValue(new Error('database is down'))
    expect(await readResult(await refresh())).toEqual([503, 'AUTH_UNAVAILABLE'])
    expect(consoleError).toHaveBeenCalledTimes(1)
})
