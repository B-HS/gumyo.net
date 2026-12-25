import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const ORIGIN = 'https://trip.test'
const EMAIL = 'visitor@example.com'
const PASSWORD = 'password-in-request'
const SESSION_TOKEN = 'SESSION-TOKEN'

const pool = mysql.createPool({ uri: 'mysql://root:x@127.0.0.1:1/none' })
void mock.module('@shared/trip/server/env', () => ({ getEnv: () => ({ BETTER_AUTH_SECRET: 'x'.repeat(32), BETTER_AUTH_URL: ORIGIN }) }))
void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => drizzle({ client: pool }) }))

const recordSocialConsents = mock<(userId: string) => Promise<void>>(async () => {})
const acceptPendingInvitesForUser = mock<(userId: string) => Promise<void>>(async () => {})
void mock.module('@entities/trip/auth/auth.consent', () => ({ recordSocialConsents }))
void mock.module('@entities/trip/auth/accept-invites', () => ({ acceptPendingInvitesForUser }))

const { getAuth } = await import('@entities/trip/auth/auth.server')
const { createAuthRoute } = await import('@shared/server/create-auth-route')
const { makeSignature } = await import('better-auth/crypto')

const { GET, POST } = createAuthRoute(getAuth)
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const send = (path: string, body: object) =>
    POST(
        new Request(`${ORIGIN}/api/auth${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'origin': ORIGIN },
            body: JSON.stringify(body),
        }),
    )

const readLog = () => inspect(consoleError.mock.calls, { depth: null })

beforeEach(() => {
    consoleError.mockClear()
    recordSocialConsents.mockClear()
    acceptPendingInvitesForUser.mockClear()
})

afterAll(() => pool.end())

test('쿠키 이름의 접두사는 trip 이다', async () => {
    const { authCookies } = await getAuth().$context
    expect(authCookies.sessionToken.name).toBe('__Secure-trip.session_token')
})

test.each([
    ['이메일', '/sign-in/email', { email: EMAIL, password: PASSWORD }],
    ['사용자명', '/sign-in/username', { username: 'visitor', password: PASSWORD }],
])('%s 로그인의 쿼리가 실패하면 코드만 답하고 입력한 값을 기록하지 않는다', async (_name, path, body) => {
    const response = await send(path, body)

    expect([response.status, await response.json()]).toEqual([503, { code: 'SERVICE_UNAVAILABLE' }])
    expect(readLog()).toContain('ECONNREFUSED')
    expect(readLog()).not.toMatch(/visitor|password-in-request/)
})

test('세션 조회의 쿼리가 실패해도 세션 토큰을 기록하지 않는다', async () => {
    const signature = await makeSignature(SESSION_TOKEN, 'x'.repeat(32))
    const cookie = `__Secure-trip.session_token=${encodeURIComponent(`${SESSION_TOKEN}.${signature}`)}`
    const response = await GET(new Request(`${ORIGIN}/api/auth/get-session`, { headers: { cookie } }))

    expect(response.status).toBeGreaterThanOrEqual(500)
    expect(readLog()).toContain('ECONNREFUSED')
    expect(readLog()).not.toContain(SESSION_TOKEN)
})

describe('로그인한 뒤', () => {
    const completeSignIn = (path: string) => getAuth().options.databaseHooks.session.create.after({ userId: 'user-1' }, { path })

    test.each([
        ['/callback/github', 1],
        ['/callback/naver', 1],
        ['/sign-in/email', 0],
        ['/sign-up/email', 0],
    ])('%s 의 세션은 약관 동의를 %d번 저장한다', async (path, count) => {
        await completeSignIn(path)

        expect(recordSocialConsents.mock.calls).toEqual(Array.from({ length: count }, () => ['user-1']))
        expect(acceptPendingInvitesForUser.mock.calls).toEqual([['user-1']])
    })

    test('동의를 저장하지 못해도 로그인과 초대는 이어지고 기록이 남는다', async () => {
        recordSocialConsents.mockRejectedValueOnce(new Error('DB'))
        await completeSignIn('/callback/github')

        expect(acceptPendingInvitesForUser).toHaveBeenCalledTimes(1)
        expect(consoleError).toHaveBeenCalledTimes(1)
    })
})

test.each(['/sign-up/email', '/update-user'])('약관 동의나 값 검사를 건너뛰는 %s 는 열지 않는다', async (path) => {
    expect((await send(path, { name: 'a', email: EMAIL, password: PASSWORD })).status).toBe(404)
})
