import { afterEach, beforeEach, describe, expect, mock, setSystemTime, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const react = await import('react')

const rememberResult = <Result>(read: () => Result) => {
    let remembered: { result: Result } | null = null
    return () => (remembered ??= { result: read() }).result
}

const readHeaders = mock(async () => new Headers())

mock.module('react', () => ({ ...react, cache: rememberResult }))
mock.module('next/headers', () => ({ headers: readHeaders }))

const { betterAuth } = await import('better-auth')
const { memoryAdapter } = await import('better-auth/adapters/memory')
const { createSessionReader } = await import('@shared/server/create-session-reader')
const { AUTH_SESSION_TOKEN, AUTH_USER, createAuthRequest, createTestAuthServer } = await import('@tests/support/create-test-auth-server')

const SESSION = { user: { id: 'user-1' } }
const DAY_MS = 86_400_000
const AUTH_URL = 'https://site.example/api/auth'

const getSession = mock<(input: { headers: Headers; query: { disableRefresh: true } }) => Promise<typeof SESSION | null>>(async () => SESSION)
const getAuth = mock(() => ({ api: { getSession } }))

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const findSessionCookie = ({ headers }: Response) => headers.getSetCookie().find((cookie) => cookie.includes('session_token='))
const setCookie = (cookie: string) => readHeaders.mockResolvedValue(new Headers({ cookie }))

beforeEach(() => {
    getAuth.mockClear()
    getSession.mockClear()
    getSession.mockResolvedValue(SESSION)
    consoleError.mockClear()
})

describe('세션 쿠키가 없을 때', () => {
    test.each(['', 'theme=dark', 'trip.session_token=a', 'better-auth.session_token='])(
        '쿠키가 %p 이면 인증 서버를 만들지 않고 null 이다',
        async (cookie) => {
            setCookie(cookie)

            expect(await createSessionReader({ getAuth })()).toBeNull()
            expect(getAuth).not.toHaveBeenCalled()
        },
    )
})

describe('세션 쿠키가 있을 때', () => {
    test.each([
        ['better-auth.session_token=a', undefined],
        ['__Secure-better-auth.session_token=a', undefined],
        ['trip.session_token=a', 'trip'],
        ['__Secure-trip.session_token=a', 'trip'],
    ])('%s 와 접두사 %p 로 요청 머리글을 넘겨 읽는다', async (cookie, cookiePrefix) => {
        setCookie(cookie)

        expect(await createSessionReader({ getAuth, cookiePrefix })()).toEqual(SESSION)
        expect(getSession.mock.lastCall?.[0].headers.get('cookie')).toBe(cookie)
    })

    test('세션을 연장하지 말라고 요청한다', async () => {
        setCookie('better-auth.session_token=a')
        await createSessionReader({ getAuth })()

        expect(getSession.mock.lastCall?.[0].query).toEqual({ disableRefresh: true })
    })

    test('한 화면을 그리는 동안 여러 번 읽어도 조회는 한 번이다', async () => {
        setCookie('better-auth.session_token=a')
        const readSession = createSessionReader({ getAuth })

        expect(await Promise.all([readSession(), readSession()])).toEqual([SESSION, SESSION])
        expect(await readSession()).toEqual(SESSION)
        expect(getSession).toHaveBeenCalledTimes(1)
    })

    test('만료된 세션은 null 이다', async () => {
        setCookie('better-auth.session_token=expired')
        getSession.mockResolvedValue(null)

        expect(await createSessionReader({ getAuth })()).toBeNull()
    })
})

describe('조회 실패', () => {
    test('null 로 바꾸지 않고 코드만 던지며 이유는 기록에 남긴다', async () => {
        const failure = new TypeError('database is down')
        setCookie('better-auth.session_token=a')
        getSession.mockRejectedValue(failure)

        await expect(createSessionReader({ getAuth })()).rejects.toMatchObject({ name: 'ApiError', code: 'INTERNAL_ERROR' })
        expect(consoleError.mock.lastCall).toContain(failure)
    })

    test('DB 가 끊겨도 던진 오류와 기록에 세션 토큰이 없다', async () => {
        const { auth, dropTable } = await createTestAuthServer()
        const signUp = await auth.handler(createAuthRequest('/sign-up/email', AUTH_USER))
        setCookie(findSessionCookie(signUp)?.split(';')[0] ?? '')
        const readSession = () => createSessionReader({ getAuth: () => auth })()
        expect(await readSession()).toMatchObject({ session: { token: AUTH_SESSION_TOKEN } })

        await dropTable('session')
        const error: unknown = await readSession().catch((reason: unknown) => reason)

        expect(error).toMatchObject({ code: 'INTERNAL_ERROR' })
        const output = inspect([error, consoleError.mock.calls], { depth: null })
        expect(output).toContain('from "session"')
        expect(output).not.toContain(AUTH_SESSION_TOKEN)
    })

    test('Next 의 렌더링 신호는 바꾸지 않고 다시 던진다', async () => {
        const signal = Object.assign(new Error('Dynamic server usage'), { digest: 'DYNAMIC_SERVER_USAGE' })
        setCookie('better-auth.session_token=a')
        getSession.mockRejectedValue(signal)

        await expect(createSessionReader({ getAuth })()).rejects.toBe(signal)
        expect(consoleError).not.toHaveBeenCalled()
    })
})

describe('쿠키의 기한', () => {
    const createAuth = (expiresInDays: number) =>
        betterAuth({
            baseURL: AUTH_URL,
            secret: 'x'.repeat(32),
            database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
            emailAndPassword: { enabled: true },
            session: { expiresIn: (expiresInDays * DAY_MS) / 1000 },
            rateLimit: { enabled: false },
        })

    afterEach(() => {
        setSystemTime()
    })

    test.each([7, 30])('%d일짜리 세션을 서버가 먼저 읽어도 뒤이은 브라우저의 조회가 쿠키를 연장한다', async (expiresInDays) => {
        const auth = createAuth(expiresInDays)
        const body = JSON.stringify({ email: 'user@example.com', password: 'password1', name: '홍길동' })
        const headers = { 'Content-Type': 'application/json', 'Origin': new URL(AUTH_URL).origin }
        const signUp = await auth.handler(new Request(`${AUTH_URL}/sign-up/email`, { method: 'POST', headers, body }))
        const cookie = findSessionCookie(signUp)?.split(';')[0] ?? ''

        setSystemTime(Date.now() + 2 * DAY_MS)
        setCookie(cookie)
        expect(await createSessionReader({ getAuth: () => auth })()).toMatchObject({ user: { email: 'user@example.com' } })

        const response = await auth.handler(new Request(`${AUTH_URL}/get-session`, { headers: { cookie } }))
        expect(findSessionCookie(response)).toContain(`Max-Age=${(expiresInDays * DAY_MS) / 1000};`)
    })
})
