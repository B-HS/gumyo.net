import { afterAll, expect, mock, spyOn, test } from 'bun:test'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

const getSession = mock<() => Promise<{ user: { id: string } } | null>>(async () => null)
mock.module('next/cache', () => createFakeNextCache().module)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const { GET } = await import('@app/sites/iidx-rank/api/extension/session/route')
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const read = async () => {
    const response = await GET()
    const body: unknown = await response.json()
    return { status: response.status, body, allowOrigin: response.headers.get('access-control-allow-origin') }
}

afterAll(close)

test('비로그인은 user 가 null 이고 로그인하면 id, 이름, 핸들만 주며 CORS 머리글이 없다', async () => {
    expect(await read()).toEqual({ status: 200, body: { success: true, data: { user: null } }, allowOrigin: null })

    getSession.mockResolvedValue({ user: { id: USER_A } })
    expect(await read()).toEqual({
        status: 200,
        body: { success: true, data: { user: { id: USER_A, name: '홍길동', handle: 'user_000000000000' } } },
        allowOrigin: null,
    })
})

test('세션을 읽지 못하면 AUTH_UNAVAILABLE 이고 이유를 기록한다', async () => {
    getSession.mockRejectedValue(new Error('database is down'))
    expect(await read()).toMatchObject({ status: 503, body: { error: { code: 'AUTH_UNAVAILABLE' } } })
    expect(consoleError).toHaveBeenCalledTimes(1)
})
