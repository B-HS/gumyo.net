import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { DrizzleQueryError } from 'drizzle-orm'
import type { AuthTableName } from '@tests/support/create-test-auth-server'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createAuthRoute, withPrivateAuthHeaders } = await import('@shared/server/create-auth-route')
const { AUTH_QUERY_VALUES, AUTH_USER, createAuthRequest, createTestAuthServer, NEW_AUTH_USER } =
    await import('@tests/support/create-test-auth-server')

const REQUEST = new Request('https://iidx.test/api/auth/get-session')
const COOKIES = ['better-auth.session_token=a; Path=/; Expires=Fri, 25 Dec 2026 00:00:00 GMT', 'better-auth.session_data=b; Path=/']

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => {
    consoleError.mockClear()
})

const readLog = () => inspect(consoleError.mock.calls, { depth: null })

const createCookieResponse = (init: ResponseInit = {}) => {
    const response = new Response('{"ok":true}', { ...init, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public' } })
    COOKIES.forEach((cookie) => response.headers.append('set-cookie', cookie))
    return response
}

describe('인증 응답의 머리글', () => {
    test('여러 쿠키를 하나씩 따로 보내고 저장하지 않게 한다', async () => {
        const response = withPrivateAuthHeaders(createCookieResponse({ status: 201, statusText: 'Created' }))

        expect(response.headers.getSetCookie()).toEqual(COOKIES)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        expect(response.headers.get('pragma')).toBe('no-cache')
        expect(response.headers.get('content-type')).toBe('application/json')
        expect([response.status, response.statusText, await response.json()]).toEqual([201, 'Created', { ok: true }])
    })

    test('본문이 없는 이동 응답의 상태와 주소를 유지한다', () => {
        const response = withPrivateAuthHeaders(new Response(null, { status: 302, headers: { location: '/login' } }))

        expect([response.status, response.headers.get('location'), response.body]).toEqual([302, '/login', null])
    })
})

describe('인증 route', () => {
    test('인증 서버는 요청이 왔을 때 부른다', async () => {
        const handler = mock<(request: Request) => Promise<Response>>(async () => createCookieResponse())
        const getAuth = mock(() => ({ handler }))
        const { GET, POST } = createAuthRoute(getAuth)

        expect(getAuth).not.toHaveBeenCalled()

        const responses = [await GET(REQUEST), await POST(REQUEST)]

        expect(handler.mock.calls).toEqual([[REQUEST], [REQUEST]])
        responses.forEach(({ headers }) => {
            expect(headers.getSetCookie()).toEqual(COOKIES)
            expect(headers.get('cache-control')).toBe('private, no-store')
        })
    })

    test.each([
        [
            '인증 서버를 만들지 못하면',
            () => {
                throw new TypeError('SECRET is missing')
            },
        ],
        ['인증 서버가 실패하면', () => ({ handler: () => Promise.reject(new TypeError('database is down')) })],
    ])('%s 코드만 담은 503 이고 이유는 기록에 남는다', async (_name, getAuth) => {
        const response = await createAuthRoute(getAuth).GET(REQUEST)

        expect([response.status, await response.json()]).toEqual([503, { code: 'SERVICE_UNAVAILABLE' }])
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        expect(response.headers.get('pragma')).toBe('no-cache')
        expect(consoleError).toHaveBeenCalledTimes(1)
    })

    test('DB 오류를 기록할 때 세션 토큰을 넣지 않는다', async () => {
        const failure = new DrizzleQueryError('select * from `session` where `token` = ?', ['SESSION-TOKEN'])
        await createAuthRoute(() => ({ handler: () => Promise.reject(failure) })).GET(REQUEST)

        expect(consoleError).toHaveBeenCalledTimes(1)
        expect(readLog()).not.toContain('SESSION-TOKEN')
    })
})

describe('실제 better-auth', () => {
    const startAuth = async () => {
        const { auth, dropTable } = await createTestAuthServer()
        const { POST } = createAuthRoute(() => auth)
        const post = (path: string, body: object) => POST(createAuthRequest(path, body))
        expect((await post('/sign-up/email', AUTH_USER)).status).toBe(200)

        return { post, dropTable }
    }

    test.each<[string, AuthTableName, string, object]>([
        ['가입', 'user', '/sign-up/email', NEW_AUTH_USER],
        ['가입', 'account', '/sign-up/email', NEW_AUTH_USER],
        ['가입', 'session', '/sign-up/email', NEW_AUTH_USER],
        ['로그인', 'user', '/sign-in/email', AUTH_USER],
        ['로그인', 'session', '/sign-in/email', AUTH_USER],
        ['소셜 로그인 시작', 'verification', '/sign-in/social', { provider: 'github', callbackURL: '/' }],
    ])('%s: %s 쿼리가 실패하면 503 이고 쿼리에 담긴 값을 기록하지 않는다', async (_name, table, path, body) => {
        const { post, dropTable } = await startAuth()
        await dropTable(table)
        const response = await post(path, body)

        expect([response.status, await response.json()]).toEqual([503, { code: 'SERVICE_UNAVAILABLE' }])
        expect(readLog()).toContain(`"${table}"`)
        expect(AUTH_QUERY_VALUES.filter((value) => readLog().includes(value))).toEqual([])
    })

    test('틀린 비밀번호는 503 이 아니라 401 이고 맞으면 로그인된다', async () => {
        const { post } = await startAuth()

        expect((await post('/sign-in/email', { ...AUTH_USER, password: 'password2' })).status).toBe(401)
        expect((await post('/sign-in/email', AUTH_USER)).status).toBe(200)
    })
})
