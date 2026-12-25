import { afterAll, afterEach, expect, mock, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { eq, inArray, sql } from 'drizzle-orm'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const ADMIN_EMAIL = 'admin@example.com'
const UNVERIFIED_ADMIN_EMAIL = 'unverified-admin@example.com'
const SOCIAL_ADMIN_EMAIL = 'social-admin@example.com'
const UNVERIFIED_SOCIAL_ADMIN_EMAIL = 'unverified-social-admin@example.com'
const BOOTSTRAP_EMAILS = [ADMIN_EMAIL, UNVERIFIED_ADMIN_EMAIL, SOCIAL_ADMIN_EMAIL, UNVERIFIED_SOCIAL_ADMIN_EMAIL].join(',')
const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url, IIDX_ADMIN_BOOTSTRAP_EMAILS: BOOTSTRAP_EMAILS, IIDX_NAVER_CLIENT_ID: 'id', IIDX_NAVER_SECRET_KEY: 'secret' })

const readHeaders = mock(async () => new Headers())
mock.module('next/headers', () => ({ headers: readHeaders }))

const { getAuth } = await import('@entities/iidx-rank/auth/auth.server')
const { readShellViewer } = await import('@entities/iidx-rank/auth/read-shell-viewer.server')
const { getEnabledSocialProviders } = await import('@entities/iidx-rank/auth/social-providers.server')
const { createAuthRoute } = await import('@shared/server/create-auth-route')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { userProfile } = await import('@shared/iidx-rank/server/db/profile-schema')

const ORIGIN = 'http://iidx-rank.localhost:31099'
const PASSWORD = 'password1'
const { GET, POST } = createAuthRoute(getAuth)
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

let clientNumber = 0
const createHeaders = (values: Record<string, string>) => {
    clientNumber += 1
    return { 'Origin': ORIGIN, 'Content-Type': 'application/json', 'X-Forwarded-For': `192.0.2.${clientNumber}`, ...values }
}
const post = (path: string, body: object, headers: Record<string, string> = {}) =>
    POST(new Request(`${ORIGIN}/api/auth${path}`, { method: 'POST', headers: createHeaders(headers), body: JSON.stringify(body) }))
const signUp = (email: string, password = PASSWORD) => post('/sign-up/email', { email, password, name: '홍길동' })
const signIn = (email: string) => post('/sign-in/email', { email, password: PASSWORD })
const toCookie = (response: Response) =>
    response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(';', 1)[0])
        .join('; ')
const readUserId = async (response: Response) => {
    const body: { user: { id: string } } = await response.json()
    return body.user.id
}

const readRole = async (id: string) => (await db.select({ role: user.role }).from(user).where(eq(user.id, id)))[0]?.role

afterEach(() => {
    consoleError.mockClear()
})
afterAll(close)

test('가입하면 기본 이름의 쿠키를 주고 프로필을 만들며 역할은 user 다', async () => {
    const response = await signUp('member@example.com')
    const cookie = toCookie(response)
    const id = await readUserId(response)

    expect(response.status).toBe(200)
    expect(cookie).toStartWith('better-auth.session_token=')
    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(await db.select({ role: user.role }).from(user).where(eq(user.id, id))).toEqual([{ role: 'user' }])
    expect(await db.select({ handle: userProfile.handle }).from(userProfile).where(eq(userProfile.userId, id))).toEqual([
        { handle: `user_${id.replaceAll('-', '').slice(0, 12)}` },
    ])

    const session = await GET(new Request(`${ORIGIN}/api/auth/get-session`, { headers: { cookie } }))
    expect(await session.json()).toMatchObject({ user: { id, email: 'member@example.com', role: 'user' } })

    readHeaders.mockResolvedValue(new Headers({ cookie }))
    expect(await readShellViewer()).toEqual({ id, name: '홍길동', email: 'member@example.com' })
})

test('목록에 있어도 확인되지 않은 메일은 가입하고 로그인해도 관리자가 되지 않는다', async () => {
    const id = await readUserId(await signUp(UNVERIFIED_ADMIN_EMAIL))
    expect(await readRole(id)).toBe('user')

    expect((await signIn(UNVERIFIED_ADMIN_EMAIL)).status).toBe(200)
    expect(await readRole(id)).toBe('user')
})

test('확인된 기존 계정은 목록에 있을 때만 로그인한 뒤 관리자가 된다', async () => {
    const listed = await readUserId(await signUp(ADMIN_EMAIL))
    const other = await readUserId(await signUp('verified@example.com'))
    await db
        .update(user)
        .set({ emailVerified: true })
        .where(inArray(user.id, [listed, other]))
    const cookie = toCookie(await signIn(ADMIN_EMAIL))
    await signIn('verified@example.com')

    expect([await readRole(listed), await readRole(other)]).toEqual(['admin', 'user'])
    const session = await GET(new Request(`${ORIGIN}/api/auth/get-session`, { headers: { cookie } }))
    expect(await session.json()).toMatchObject({ user: { id: listed, role: 'admin' } })
})

test('소셜 가입은 제공자가 확인해 준 목록의 메일만 관리자가 된다', async () => {
    const { internalAdapter } = await getAuth().$context
    const createSocialUser = async (email: string, emailVerified: boolean) => {
        const { user: created } = await internalAdapter.createOAuthUser(
            { email, emailVerified, name: '홍길동' },
            { providerId: 'github', accountId: email },
        )
        return readRole(created.id)
    }

    expect(await createSocialUser(SOCIAL_ADMIN_EMAIL, true)).toBe('admin')
    expect(await createSocialUser(UNVERIFIED_SOCIAL_ADMIN_EMAIL, false)).toBe('user')
    expect(await createSocialUser('social@example.com', true)).toBe('user')
})

test('이미 관리자인 계정은 확인되지 않았거나 목록에 없어도 로그인한 뒤 그대로다', async () => {
    const id = await readUserId(await signUp('appointed@example.com'))
    await db.update(user).set({ role: 'admin' }).where(eq(user.id, id))
    await signIn('appointed@example.com')

    expect(await readRole(id)).toBe('admin')
})

test('역할은 요청으로 정할 수 없다', async () => {
    const cookie = toCookie(await signUp('member2@example.com'))
    const update = await post('/update-user', { name: '김철수', role: 'admin' }, { cookie })
    expect(update.status).toBe(400)
    expect(await db.select({ role: user.role }).from(user).where(eq(user.email, 'member2@example.com'))).toEqual([{ role: 'user' }])
})

test('로그인하고 로그아웃하면 세션이 사라진다', async () => {
    await signUp('leaver@example.com')
    const cookie = toCookie(await post('/sign-in/email', { email: 'leaver@example.com', password: PASSWORD }))
    expect((await post('/sign-out', {}, { cookie })).status).toBe(200)

    const session = await GET(new Request(`${ORIGIN}/api/auth/get-session`, { headers: { cookie } }))
    expect(await session.json()).toBeNull()
})

test('중복 이메일, 짧은 비밀번호, 틀린 비밀번호를 거절한다', async () => {
    await signUp('taken@example.com')
    const responses = [
        await signUp('taken@example.com'),
        await signUp('short@example.com', 'short'),
        await post('/sign-in/email', { email: 'taken@example.com', password: 'password2' }),
    ]

    expect(responses.map(({ status }) => status)).toEqual([422, 400, 401])
})

test('사이트의 출처와 인증 주소의 출처만 믿는다', () => {
    expect(getAuth().options.trustedOrigins).toEqual(['https://iidx.hyns.dev', ORIGIN])
})

test('아이디와 비밀 값이 모두 있는 제공자만 켠다', () => {
    expect(getEnabledSocialProviders()).toEqual(['naver'])
    expect(Object.keys(getAuth().options.socialProviders)).toEqual(['naver'])
})

test('프로필을 만들지 못해도 가입은 끝나고 이유를 기록한다', async () => {
    await db.run(sql.raw('alter table user_profile rename to user_profile_away'))
    const response = await signUp('unlucky@example.com')
    await db.run(sql.raw('alter table user_profile_away rename to user_profile'))

    expect(response.status).toBe(200)
    expect(consoleError).toHaveBeenCalledTimes(1)
})

test('DB 가 끊기면 503 이고 기록에 이메일과 세션 토큰이 없다', async () => {
    const email = 'outage@example.com'
    const cookie = toCookie(await signUp(email))
    const token = decodeURIComponent(cookie.split('=')[1] ?? '').split('.')[0] ?? ''
    await db.run(sql.raw('alter table user rename to user_away'))
    await db.run(sql.raw('alter table session rename to session_away'))
    const response = await post('/sign-in/email', { email, password: PASSWORD })
    readHeaders.mockResolvedValue(new Headers({ cookie }))

    expect([response.status, await response.json()]).toEqual([503, { code: 'SERVICE_UNAVAILABLE' }])
    expect(await readShellViewer()).toBeUndefined()

    const output = inspect(consoleError.mock.calls, { depth: null })
    expect(token.length).toBeGreaterThan(10)
    expect(output).toContain('"session"')
    expect([email, token].filter((value) => output.includes(value))).toEqual([])
})
