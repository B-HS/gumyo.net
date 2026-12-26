import { afterAll, afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const react = await import('react')

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'admin' }
const SESSION_COOKIE = 'better-auth.session_token=token'
const CLOSED_URL = 'http://127.0.0.1:1'
const SESSION_TIMEOUT_MS = 5000
const SHORT_TIMEOUT_MS = 50

const rememberedResults = new Map<unknown, unknown>()
let cookieHeader = SESSION_COOKIE

const rememberResult = (read: () => unknown) => () => {
    if (!rememberedResults.has(read)) rememberedResults.set(read, read())
    return rememberedResults.get(read)
}

mock.module('react', () => ({ ...react, cache: rememberResult }))
mock.module('next/headers', () => ({
    headers: async () => new Headers({ 'Cookie': cookieHeader, 'X-Forwarded-For': '203.0.113.7' }),
}))

const { z } = await import('zod')
const { createHubSessionReader, getHubSession, readHubSession } = await import('@entities/auth/session.server')

const respond = mock<(request: { path: string; cookie: string | null }) => Response | Promise<Response>>()
const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: ({ url, headers }) => {
        const { pathname, search } = new URL(url)
        return respond({ path: `${pathname}${search}`, cookie: headers.get('Cookie') })
    },
})
const logError = spyOn(console, 'error')

const createTimeoutSignal = AbortSignal.timeout.bind(AbortSignal)

const createUnfinishedResponse = () =>
    new Response(new ReadableStream({ start: (controller) => controller.enqueue(new TextEncoder().encode('{"user":')) }))

const readLog = () => logError.mock.calls.flat().join('\n')

beforeEach(() => {
    rememberedResults.clear()
    cookieHeader = SESSION_COOKIE
    process.env.HUB_API_URL = server.url.origin
    respond.mockReset()
    respond.mockImplementation(() => Response.json({ session: { id: 'session-1' }, user: USER }))
    logError.mockReset()
    logError.mockImplementation(() => undefined)
})

afterEach(() => {
    delete process.env.HUB_API_URL
})

afterAll(() => {
    logError.mockRestore()
    return server.stop(true)
})

describe('세션 쿠키', () => {
    test.each(['', 'theme=dark', 'better-auth.session_data=data', 'trip.session_token=token'])(
        '%p 만 있으면 hub 를 부르지 않는다',
        async (cookies) => {
            cookieHeader = cookies

            expect(await getHubSession()).toBeNull()
            expect(respond).not.toHaveBeenCalled()
        },
    )

    test.each(['better-auth.session_token', '__Secure-better-auth.session_token'])('%s 가 있으면 그 쿠키로 읽는다', async (name) => {
        cookieHeader = `${name}=token`

        expect(await getHubSession()).toEqual({ user: USER, permissions: {} })
        expect(respond.mock.lastCall?.[0].cookie).toBe(`${name}=token`)
    })

    test('이름이 같은 쿠키가 여럿이면 모두 넘겨 hub 가 고르게 한다', async () => {
        cookieHeader = 'better-auth.session_token=other; theme=dark; better-auth.session_token=token'
        await getHubSession()

        expect(respond.mock.lastCall?.[0].cookie).toBe('better-auth.session_token=other; better-auth.session_token=token')
    })
})

describe('hub 요청', () => {
    test('서버에서 읽을 때는 세션을 연장하지 않는다', async () => {
        await getHubSession()

        expect(respond.mock.lastCall?.[0].path).toBe('/api/auth/get-session?disableRefresh=true')
    })

    test('한 요청에서 여러 번 불러도 hub 요청은 한 번이다', async () => {
        expect(await Promise.all([getHubSession(), getHubSession()])).toEqual([
            { user: USER, permissions: {} },
            { user: USER, permissions: {} },
        ])
        expect(await getHubSession()).toEqual({ user: USER, permissions: {} })
        expect(respond).toHaveBeenCalledTimes(1)
    })

    test('만료된 쿠키는 기록 없이 null 이다', async () => {
        respond.mockImplementation(() => Response.json(null))

        expect(await getHubSession()).toBeNull()
        expect(logError).not.toHaveBeenCalled()
    })
})

describe('실패', () => {
    test('응답이 스키마와 다르면 null 이고 이름과 이메일 없이 이유를 남긴다', async () => {
        respond.mockImplementation(() => Response.json({ user: { ...USER, id: 1 } }))

        expect(await getHubSession()).toBeNull()
        expect(readLog()).toContain('user.id')
        expect(readLog()).not.toContain(USER.name)
        expect(readLog()).not.toContain(USER.email)
    })

    test.each([
        ['오류 응답', () => Response.json({ message: USER.email, code: 'FAILED_TO_GET_SESSION' }, { status: 500 }), '(500)'],
        ['요청 제한', () => new Response(null, { status: 429 }), 'RATE_LIMITED (429)'],
        ['JSON 이 아닌 응답', () => new Response(`<p>${USER.email}</p>`), 'INVALID_RESPONSE'],
    ])('%s 은 null 이고 코드와 상태만 남긴다', async (_name, createResponse, reason) => {
        respond.mockImplementation(createResponse)

        expect(await getHubSession()).toBeNull()
        expect(readLog()).toContain(reason)
        expect(readLog()).not.toContain(USER.email)
    })

    test('hub 에 연결하지 못하면 null 이고 이유를 남긴다', async () => {
        process.env.HUB_API_URL = CLOSED_URL

        expect(await getHubSession()).toBeNull()
        expect(readLog()).toContain('NETWORK (0)')
    })

    test.each([
        ['답하지 않으면', () => new Promise<Response>(() => undefined)],
        ['본문을 끝내지 않으면', createUnfinishedResponse],
    ])('hub 가 연결만 받고 %s 제한 시간 뒤에 null 이고 이유를 남긴다', async (_name, createResponse) => {
        const timeoutSpy = spyOn(AbortSignal, 'timeout').mockImplementation(() => createTimeoutSignal(SHORT_TIMEOUT_MS))
        respond.mockImplementation(createResponse)

        expect(await getHubSession()).toBeNull()
        expect(respond).toHaveBeenCalledTimes(1)
        expect(timeoutSpy.mock.calls).toEqual([[SESSION_TIMEOUT_MS]])
        expect(readLog()).toContain('NETWORK (0)')
        timeoutSpy.mockRestore()
    })

    test('Next 의 렌더링 신호는 삼키지 않고 다시 던진다', async () => {
        const signal = Object.assign(new Error('Dynamic server usage'), { digest: 'DYNAMIC_SERVER_USAGE' })
        const fetchSpy = spyOn(globalThis, 'fetch').mockRejectedValueOnce(signal)

        await expect(getHubSession()).rejects.toBe(signal)
        fetchSpy.mockRestore()
    })
})

describe('readHubSession', () => {
    test('쿠키가 없거나 hub 가 null 을 주면 null 이다', async () => {
        respond.mockImplementation(() => Response.json(null))
        expect(await readHubSession()).toBeNull()

        rememberedResults.clear()
        cookieHeader = ''
        expect(await readHubSession()).toBeNull()
        expect(respond).toHaveBeenCalledTimes(1)
    })

    test('hub 의 오류 응답은 비로그인으로 다루지 않고 던진다', async () => {
        respond.mockImplementation(() => new Response(null, { status: 500 }))

        await expect(readHubSession()).rejects.toMatchObject({ name: 'ApiError', status: 500 })
    })

    test('hub 가 제한 시간 안에 답하지 않으면 던진다', async () => {
        const timeoutSpy = spyOn(AbortSignal, 'timeout').mockImplementation(() => createTimeoutSignal(SHORT_TIMEOUT_MS))
        respond.mockImplementation(() => new Promise<Response>(() => undefined))

        await expect(readHubSession()).rejects.toMatchObject({ name: 'ApiError', code: 'NETWORK' })
        timeoutSpy.mockRestore()
    })

    test('getHubSession 과 함께 불러도 hub 요청은 한 번이다', async () => {
        expect(await readHubSession()).toEqual(await getHubSession())
        expect(respond).toHaveBeenCalledTimes(1)
    })
})

describe('사이트마다의 세션', () => {
    const { getSession, readSession } = createHubSessionReader({
        path: '/api/example/auth/get-session',
        sessionCookieName: 'example.session',
        schema: z.object({ user: z.object({ handle: z.string() }) }).nullable(),
    })

    test('정한 주소를 그 사이트의 쿠키만으로 읽고 자기 스키마로 검사한다', async () => {
        cookieHeader = `${SESSION_COOKIE}; __Host-example.session=own`
        respond.mockImplementation(() => Response.json({ user: { handle: 'hong' } }))

        expect(await readSession()).toEqual({ user: { handle: 'hong' } })
        expect(respond.mock.lastCall?.[0]).toEqual({
            path: '/api/example/auth/get-session?disableRefresh=true',
            cookie: '__Host-example.session=own',
        })
    })

    test('hub 로그인의 쿠키만 있으면 비로그인이다', async () => {
        expect(await getSession()).toBeNull()
        expect(respond).not.toHaveBeenCalled()
    })
})
