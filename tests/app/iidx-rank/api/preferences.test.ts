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

const { GET, PATCH } = await import('@app/sites/iidx-rank/api/preferences/display/route')
const { userDisplayPreference } = await import('@shared/iidx-rank/server/db/preferences-schema')

const DEFAULTS = { versionDisplay: 'logo', logoOpacity: 10 }
const INPUT = { versionDisplay: 'title', logoOpacity: 55 }

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const signIn = (id: string) => getSession.mockResolvedValue({ user: { id, role: 'user' } })
const patch = (body: object, headers: Record<string, string> = {}) =>
    PATCH(
        new Request(`${ORIGIN}/api/preferences/display`, {
            method: 'PATCH',
            headers: { 'Origin': ORIGIN, 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify(body),
        }),
    )
const readFailure = async (response: Response) => {
    const body: { error: { code: string; message: string } } = await response.json()
    return { status: response.status, ...body.error }
}
const readPreferences = async () => {
    const body: { data: object } = await (await GET()).json()
    return body.data
}

beforeEach(async () => {
    await db.delete(userDisplayPreference)
    nextCache.entries.clear()
    nextCache.revalidateTag.mockClear()
    signIn(USER_A)
})
afterEach(() => {
    consoleError.mockClear()
})
afterAll(close)

test('저장한 직후의 조회가 새 값이고 다른 사용자는 기본값이다', async () => {
    expect(await readPreferences()).toEqual({ userId: USER_A, preferences: DEFAULTS })
    expect((await patch(INPUT)).status).toBe(200)
    expect(await readPreferences()).toEqual({ userId: USER_A, preferences: INPUT })
    expect(nextCache.revalidateTag.mock.calls).toEqual([[`user:${USER_A}:display-preferences`, { expire: 0 }]])

    signIn(USER_B)
    expect(await readPreferences()).toEqual({ userId: USER_B, preferences: DEFAULTS })
})

test('다른 계정의 화면이 보낸 저장은 409 이고 저장되지 않는다', async () => {
    expect(await readFailure(await patch(INPUT, { 'X-Viewer-Id': USER_B }))).toMatchObject({ status: 409, code: 'VIEWER_CHANGED' })
    expect(await db.select().from(userDisplayPreference)).toEqual([])
    expect((await patch(INPUT, { 'X-Viewer-Id': USER_A })).status).toBe(200)
})

test('다른 출처, 틀린 본문, 비로그인을 거절한다', async () => {
    expect(await readFailure(await patch(INPUT, { Origin: 'https://evil.example' }))).toMatchObject({ status: 403, code: 'ORIGIN_NOT_ALLOWED' })
    expect(await readFailure(await patch({ ...INPUT, logoOpacity: 101 }))).toMatchObject({ status: 400, code: 'INVALID_INPUT' })

    getSession.mockResolvedValue(null)
    expect(await readFailure(await patch(INPUT))).toMatchObject({ status: 401, code: 'AUTH_REQUIRED' })
    expect(await readFailure(await GET())).toMatchObject({ status: 401, code: 'AUTH_REQUIRED' })
})

test('세션을 읽지 못하면 PREFERENCES_UNAVAILABLE 이고 이유를 한 번씩 기록한다', async () => {
    getSession.mockRejectedValue(new Error('database is down'))

    expect([await readFailure(await GET()), await readFailure(await patch(INPUT))]).toMatchObject([
        { status: 503, code: 'PREFERENCES_UNAVAILABLE' },
        { status: 503, code: 'PREFERENCES_UNAVAILABLE' },
    ])
    expect(consoleError).toHaveBeenCalledTimes(2)
})
