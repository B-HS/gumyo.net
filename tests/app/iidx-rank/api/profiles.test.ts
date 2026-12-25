import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { createFakeNextCache } from '@tests/support/iidx-rank/fake-next-cache'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A, USER_B } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })
await createUserRows(db)

const nextCache = createFakeNextCache()
const getSession = mock<() => Promise<{ user: { id: string } } | null>>(async () => null)
mock.module('next/cache', () => nextCache.module)
mock.module('next/server', () => ({ connection: async () => {} }))
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const me = await import('@app/sites/iidx-rank/api/profiles/me/route')
const profile = await import('@app/sites/iidx-rank/api/profiles/[handle]/route')
const records = await import('@app/sites/iidx-rank/api/profiles/[handle]/records/route')
const follow = await import('@app/sites/iidx-rank/api/profiles/[handle]/follow/route')
const users = await import('@app/sites/iidx-rank/api/users/route')
const { userFollow, userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const TIMESTAMP = '2026-12-20T00:00:00.000Z'
const INPUT = { name: '새 이름', handle: 'player_a', bio: '', isPublic: true, avatarKey: null }
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const signIn = (id: string) => getSession.mockResolvedValue({ user: { id } })
const context = (handle: string) => ({ params: Promise.resolve({ handle }) })
const patch = (body: object, headers: Record<string, string> = {}) =>
    me.PATCH(
        new Request(`${ORIGIN}/api/profiles/me`, {
            method: 'PATCH',
            headers: { 'Origin': ORIGIN, 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify(body),
        }),
    )
const get = (handle: string) => profile.GET(new Request(`${ORIGIN}/api/profiles/${handle}`), context(handle))
const putFollow = (handle: string, origin = ORIGIN) =>
    follow.PUT(new Request(`${ORIGIN}/api/profiles/${handle}/follow`, { method: 'PUT', headers: { Origin: origin } }), context(handle))
const readFailure = async (response: Response) => {
    const body: { error: { code: string } } = await response.json()
    return [response.status, body.error.code]
}
const readNames = async () => (await db.query.user.findMany({ columns: { name: true } })).map(({ name }) => name)

beforeEach(async () => {
    consoleError.mockClear()
    nextCache.revalidateTag.mockClear()
    await db.delete(userFollow)
    await db.delete(userProfile)
    await db.insert(userProfile).values([
        { userId: USER_A, handle: 'player_a', isPublic: true, createdAt: TIMESTAMP, updatedAt: TIMESTAMP },
        { userId: USER_B, handle: 'player_b', createdAt: TIMESTAMP, updatedAt: TIMESTAMP },
    ])
    signIn(USER_A)
})
afterAll(close)

test('다른 계정의 화면이 보낸 저장과 겹치는 핸들은 코드가 다른 409 이고 저장되지 않는다', async () => {
    const names = await readNames()
    expect(await readFailure(await patch(INPUT, { 'X-Viewer-Id': USER_B }))).toEqual([409, 'VIEWER_CHANGED'])
    expect(await readFailure(await patch({ ...INPUT, handle: 'player_b' }, { 'X-Viewer-Id': USER_A }))).toEqual([409, 'HANDLE_TAKEN'])
    expect(await readNames()).toEqual(names)
    expect(nextCache.revalidateTag).not.toHaveBeenCalled()

    expect((await patch(INPUT, { 'X-Viewer-Id': USER_A })).status).toBe(200)
    expect(await readNames()).toContain(INPUT.name)
    expect(nextCache.revalidateTag.mock.calls).toEqual([['users:recent', { expire: 0 }]])
})

test('쓰기는 다른 출처, 비로그인, 틀린 입력을 거절한다', async () => {
    expect(await readFailure(await patch(INPUT, { Origin: 'https://evil.example' }))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
    expect(await readFailure(await putFollow('player_a', 'https://evil.example'))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
    expect(await readFailure(await patch({ ...INPUT, userId: USER_B }))).toEqual([400, 'INVALID_INPUT'])
    expect(await readFailure(await patch({ ...INPUT, avatarKey: 'avatar/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png' }))).toEqual([
        400,
        'INVALID_AVATAR',
    ])
    expect(await readFailure(await putFollow('player_a'))).toEqual([400, 'CANNOT_FOLLOW_SELF'])

    getSession.mockResolvedValue(null)
    expect(await readFailure(await patch(INPUT))).toEqual([401, 'AUTH_REQUIRED'])
    expect(await readFailure(await putFollow('player_a'))).toEqual([401, 'AUTH_REQUIRED'])
    expect(await readFailure(await me.GET())).toEqual([401, 'AUTH_REQUIRED'])
    expect(await db.$count(userFollow)).toBe(0)
})

test('비공개, 없는 핸들, 형식이 틀린 핸들은 같은 404 이고 본인은 읽는다', async () => {
    const responses = [await get('player_b'), await get('missing'), await get('BAD-HANDLE'), await putFollow('player_b')]
    expect(await Promise.all(responses.map(readFailure))).toEqual(responses.map(() => [404, 'PROFILE_NOT_FOUND']))
    expect(await readFailure(await records.GET(new Request(ORIGIN), context('player_b')))).toEqual([404, 'PROFILE_NOT_FOUND'])

    signIn(USER_B)
    expect((await get('player_b')).status).toBe(200)
    expect((await records.GET(new Request(ORIGIN), context('player_b'))).status).toBe(200)
})

test('세션을 읽지 못하면 PROFILE_UNAVAILABLE 이고 이유를 한 번씩 기록한다', async () => {
    getSession.mockRejectedValue(new Error('database is down'))
    const responses = [await me.GET(), await patch(INPUT), await get('player_a'), await putFollow('player_a')]
    expect(await Promise.all(responses.map(readFailure))).toEqual(responses.map(() => [503, 'PROFILE_UNAVAILABLE']))
    expect(consoleError).toHaveBeenCalledTimes(responses.length)
})

test('사용자 목록은 로그인 없이 열리고 틀린 쪽 번호는 400 이다', async () => {
    expect((await users.GET(new Request(`${ORIGIN}/api/users`))).status).toBe(200)
    expect(await readFailure(await users.GET(new Request(`${ORIGIN}/api/users?page=0`)))).toEqual([400, 'VALIDATION_ERROR'])
})
