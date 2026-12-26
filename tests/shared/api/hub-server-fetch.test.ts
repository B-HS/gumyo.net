import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { withoutDom } from '@tests/support/without-dom'

const CLOSED_URL = 'http://127.0.0.1:1'
const LOGIN_COOKIE = '__Secure-better-auth.session_token=token.a%2Bb%2Fc%3D; better-auth.session_data=data'
const OTHER_COOKIE = 'theme=dark; sidebar_state=true'
const APP_COOKIE = '__Secure-trip.session_token=trip'
const VISITOR_ADDRESS = '203.0.113.7'

let requestHeaders = new Headers()
let respond: (request: Request) => Response | Promise<Response> = () => Response.json({ success: true, data: null })
let server: ReturnType<typeof Bun.serve>
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>>

mock.module('next/headers', () => ({ headers: async () => requestHeaders }))

const { fetchAsViewer, fetchAsViewerOrNull, fetchPublic, fetchPublicOrNull, requestAsViewer, requestPerVisitor } =
    await import('@shared/api/hub-server-fetch')

const echoSchema = createApiDataSchema(z.object({ url: z.string(), cookie: z.string().nullable(), forwardedFor: z.string().nullable() }))

const echo = (request: Request) => {
    const { pathname, search } = new URL(request.url)
    const data = { url: `${pathname}${search}`, cookie: request.headers.get('Cookie'), forwardedFor: request.headers.get('X-Forwarded-For') }
    return Response.json({ success: true, data })
}

beforeAll(async () => {
    await withoutDom()
    server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (request) => respond(request) })
})

beforeEach(() => {
    requestHeaders = new Headers({ 'Cookie': `${OTHER_COOKIE}; ${LOGIN_COOKIE}; ${APP_COOKIE}`, 'X-Forwarded-For': VISITOR_ADDRESS })
    respond = echo
    process.env.HUB_API_URL = server.url.origin
    fetchSpy = spyOn(globalThis, 'fetch')
})

afterEach(() => {
    fetchSpy.mockRestore()
    delete process.env.HUB_API_URL
})

afterAll(() => server.stop(true))

describe('공개 조회', () => {
    test('쿠키와 방문자 주소를 보내지 않고 태그와 300초로 캐시한다', async () => {
        const tags = ['posts'] as const

        expect(await fetchPublic('/api/blog/posts', echoSchema, { tags, query: { page: 1, keyword: '' } })).toEqual({
            url: '/api/blog/posts?page=1',
            cookie: null,
            forwardedFor: null,
        })
        expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ next: { revalidate: 300, tags: ['posts'] } })
        expect(fetchSpy.mock.lastCall?.[1]).not.toHaveProperty('cache')
    })

    test('재검증 주기를 인자로 바꾼다', async () => {
        await fetchPublic('/api/x', echoSchema, { tags: ['web-resume'], revalidate: 60 })
        expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ next: { revalidate: 60, tags: ['web-resume'] } })

        await fetchPublicOrNull('/api/x', echoSchema, { tags: [], revalidate: 600 })
        expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ next: { revalidate: 600, tags: [] } })
    })

    test('방문자별 요청은 로그인해 있어도 쿠키 없이 방문자 주소만 보내고 캐시하지 않는다', async () => {
        const options = { tags: ['posts'], query: { keyword: 'bun' }, isPerVisitor: true }
        const expected = { url: '/api/blog/posts?keyword=bun', cookie: null, forwardedFor: '203.0.113.7' }

        for (const fetchPosts of [fetchPublic, fetchPublicOrNull]) {
            expect(await fetchPosts('/api/blog/posts', echoSchema, options)).toEqual(expected)
            expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ cache: 'no-store' })
            expect(fetchSpy.mock.lastCall?.[1]).not.toHaveProperty('next')
        }
    })

    test('404 는 OrNull 만 null 로 바꾸고 다른 실패는 던진다', async () => {
        respond = () => Response.json({ success: false, error: { code: 'BLOG_POST_NOT_FOUND', message: '없다' } }, { status: 404 })
        expect(await fetchPublicOrNull('/api/x', echoSchema, { tags: [] })).toBeNull()
        await expect(fetchPublic('/api/x', echoSchema, { tags: [] })).rejects.toMatchObject({ code: 'BLOG_POST_NOT_FOUND', status: 404 })

        respond = () => Response.json({ success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: '많다' } }, { status: 429 })
        await expect(fetchPublicOrNull('/api/x', echoSchema, { tags: [] })).rejects.toMatchObject({ code: 'RATE_LIMITED', status: 429 })
    })

    test('연결 실패는 NETWORK 다', async () => {
        process.env.HUB_API_URL = CLOSED_URL

        await expect(fetchPublic('/api/x', echoSchema, { tags: [] })).rejects.toMatchObject({ code: 'NETWORK', status: 0 })
    })

    test('Next 의 렌더링 신호는 바꾸지 않고 다시 던진다', async () => {
        const signal = Object.assign(new Error('Dynamic server usage'), { digest: 'DYNAMIC_SERVER_USAGE' })
        fetchSpy.mockRejectedValueOnce(signal)

        await expect(fetchPublic('/api/x', echoSchema, { tags: [] })).rejects.toBe(signal)
    })
})

describe('시간 제한', () => {
    const answerNever = () => new Promise<Response>(() => undefined)

    const spyOnTimeout = () => spyOn(AbortSignal, 'timeout')

    test('조회는 20초, 변경은 45초이고 인자로 바꾼다', async () => {
        const timeout = spyOnTimeout()

        await fetchPublic('/api/x', echoSchema, { tags: [] })
        await fetchAsViewer('/api/x', echoSchema)
        await requestAsViewer('/api/x', { method: 'POST', body: {} })
        await fetchPublic('/api/x', echoSchema, { tags: [], isPerVisitor: true, timeoutMs: 7 * 1000 })
        await requestAsViewer('/api/x', { timeoutMs: 5000 })

        expect(timeout.mock.calls).toEqual([[20_000], [20_000], [45_000], [7000], [5000]])
        timeout.mockRestore()
    })

    test('답하지 않으면 끊고 한 번만 보낸 채 원인을 기록한다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        respond = answerNever

        await expect(requestAsViewer('/api/x', { method: 'POST', query: { key: 'secret' }, timeoutMs: 50 })).rejects.toMatchObject({
            code: 'NETWORK',
            status: 0,
            cause: 'TimeoutError',
        })
        expect(fetchSpy).toHaveBeenCalledTimes(1)
        expect(logError.mock.calls).toEqual([['[hub] POST /api/x 의 답을 받지 못했다: NETWORK (0): TimeoutError']])
        logError.mockRestore()
    })

    test('경로에 붙은 쿼리는 기록하지 않는다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        respond = answerNever

        await expect(requestPerVisitor('/api/image?text=typed-by-visitor', { timeoutMs: 50 })).rejects.toMatchObject({ code: 'NETWORK' })
        expect(logError.mock.calls).toEqual([['[hub] GET /api/image 의 답을 받지 못했다: NETWORK (0): TimeoutError']])
        logError.mockRestore()
    })

    test('한 요청에서 답을 받지 못한 조회는 다시 기다리지 않고, 다음 요청에서는 다시 부른다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        const readForVisitor = () => fetchPublic('/api/x', echoSchema, { tags: [], isPerVisitor: true, timeoutMs: 50 })
        const readForViewer = () => fetchAsViewer('/api/x', echoSchema, undefined, { timeoutMs: 50 })
        respond = answerNever

        for (const read of [readForVisitor, readForVisitor, readForViewer, readForViewer])
            await expect(read()).rejects.toMatchObject({ code: 'NETWORK' })
        expect(fetchSpy).toHaveBeenCalledTimes(2)

        respond = echo
        await expect(readForVisitor()).rejects.toMatchObject({ code: 'NETWORK' })
        requestHeaders = new Headers(requestHeaders)
        expect(await readForVisitor()).toMatchObject({ url: '/api/x' })
        logError.mockRestore()
    })

    test('hub 가 거절한 조회는 한 요청에서도 다시 부른다', async () => {
        respond = () => new Response(null, { status: 503 })
        await expect(fetchAsViewer('/api/x', echoSchema)).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' })

        respond = echo
        expect(await fetchAsViewer('/api/x', echoSchema)).toMatchObject({ url: '/api/x' })
    })

    test('머리글만 보내고 멈춰도 끊는다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        respond = () => new Response(new ReadableStream({ start: (controller) => controller.enqueue(new TextEncoder().encode('{')) }))

        await expect(fetchAsViewer('/api/x', echoSchema, undefined, { timeoutMs: 100 })).rejects.toMatchObject({ code: 'NETWORK', status: 0 })
        logError.mockRestore()
    })

    test('부르는 쪽이 취소하면 AbortError 를 그대로 던지고 기록하지 않는다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        respond = answerNever
        const controller = new AbortController()
        const request = requestAsViewer('/api/x', { signal: controller.signal })
        setTimeout(() => controller.abort(), 20)

        await expect(request).rejects.toMatchObject({ name: 'AbortError' })
        expect(logError).not.toHaveBeenCalled()
        logError.mockRestore()
    })
})

describe('사용자 조회', () => {
    test('로그인 쿠키와 방문자 주소만 넘기고 캐시하지 않는다', async () => {
        expect(await fetchAsViewer('/api/drive/assets', echoSchema, { folderId: 'root', page: undefined })).toEqual({
            url: '/api/drive/assets?folderId=root',
            cookie: LOGIN_COOKIE,
            forwardedFor: '203.0.113.7',
        })
        expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ cache: 'no-store' })
        expect(fetchSpy.mock.lastCall?.[1]).not.toHaveProperty('next')
    })

    test('로그인 쿠키와 방문자 주소가 없으면 머리글을 만들지 않는다', async () => {
        requestHeaders = new Headers({ Cookie: OTHER_COOKIE })

        expect(await fetchAsViewer('/api/x', echoSchema)).toMatchObject({ cookie: null, forwardedFor: null })
    })

    test('이름이 같은 로그인 쿠키를 순서대로 모두 넘긴다', async () => {
        const cookie = 'better-auth.session_token=first; better-auth.session_token=second'
        requestHeaders = new Headers({ Cookie: cookie })

        expect(await fetchAsViewer('/api/x', echoSchema)).toMatchObject({ cookie })
    })

    test('세션 쿠키의 이름을 주면 그 사이트의 로그인 쿠키만 넘긴다', async () => {
        const options = { sessionCookieName: 'trip.session_token' } as const

        expect(await fetchAsViewer('/api/x', echoSchema, { a: 1 }, options)).toMatchObject({ url: '/api/x?a=1', cookie: APP_COOKIE })
        expect(await fetchAsViewerOrNull('/api/x', echoSchema, undefined, options)).toMatchObject({ cookie: APP_COOKIE })
    })

    test('404 는 OrNull 만 null 로 바꾼다', async () => {
        respond = () => new Response(null, { status: 404 })

        expect(await fetchAsViewerOrNull('/api/x', echoSchema)).toBeNull()
        await expect(fetchAsViewer('/api/x', echoSchema)).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 })
    })

    test('변경 요청의 메서드와 본문을 보낸다', async () => {
        const response = await requestAsViewer('/api/resume/web', { method: 'PATCH', body: { id: 1 } })

        expect(response.status).toBe(200)
        expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ method: 'PATCH', body: '{"id":1}' })
    })

    test('연결 실패는 NETWORK 다', async () => {
        process.env.HUB_API_URL = CLOSED_URL

        await expect(requestAsViewer('/api/x')).rejects.toMatchObject({ code: 'NETWORK', status: 0 })
    })
})
