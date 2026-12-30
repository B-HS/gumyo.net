import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub, sendBrowserRequest } from '@shared/api/client-fetch'
import { withoutDom } from '@tests/support/without-dom'

const CLOSED_URL = 'http://127.0.0.1:1/'
const okSchema = createApiDataSchema(z.unknown())

let respond: (request: Request) => Response | Promise<Response> = () => Response.json({ success: true, data: null })
let server: ReturnType<typeof Bun.serve>

beforeAll(async () => {
    await withoutDom()
    server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (request) => respond(request) })
})

afterEach(() => {
    respond = () => Response.json({ success: true, data: null })
})

afterAll(() => server.stop(true))

const createUrl = (path: string) => new URL(path, server.url).href

const createStalledResponse = () => {
    const chunk = new TextEncoder().encode('{"success":true,')
    return new Response(new ReadableStream({ start: (controller) => controller.enqueue(chunk) }), { headers: { 'Content-Type': 'application/json' } })
}

describe('clientFetch', () => {
    test('본문과 추가 머리글을 보내고 data 를 돌려준다', async () => {
        respond = async (request) =>
            Response.json({
                success: true,
                data: { method: request.method, channel: request.headers.get('X-Import-Channel'), body: await request.json() },
            })

        const init = { method: 'POST', body: { rows: 2 }, headers: { 'X-Import-Channel': 'extension' } } as const
        expect(await clientFetch(createUrl('/api/imports'), okSchema, init)).toEqual({ method: 'POST', channel: 'extension', body: { rows: 2 } })
    })

    test('FormData 의 경계 값은 런타임이 넣는다', async () => {
        respond = async (request) => {
            const file = (await request.formData()).get('file')
            return Response.json({ success: true, data: file instanceof Blob ? await file.text() : null })
        }
        const body = new FormData()
        body.append('file', new Blob(['image']), 'a.png')

        expect(await clientFetch(createUrl('/api/uploads'), okSchema, { method: 'POST', body })).toBe('image')
    })

    test('정한 시간 안에 답이 없으면 그만둔다', async () => {
        respond = () => new Promise(() => undefined)
        const failure = await clientFetch(createUrl('/api/slow'), okSchema, { timeoutMs: 20 }).catch((error: unknown) => error)
        expect(failure).toMatchObject({ code: 'NETWORK' })
    })

    test('시간을 정해도 부른 쪽이 먼저 그만둘 수 있다', async () => {
        respond = () => new Promise(() => undefined)
        const controller = new AbortController()
        const request = clientFetch(createUrl('/api/slow'), okSchema, { timeoutMs: 60_000, signal: controller.signal })
        controller.abort()
        expect(await request.catch((error: unknown) => error)).toMatchObject({ name: 'AbortError' })
    })

    test('쿠키를 항상 함께 보내도록 요청한다', async () => {
        const fetchSpy = spyOn(globalThis, 'fetch')

        await clientFetch(createUrl('/api/x'), okSchema)
        expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ method: 'GET', credentials: 'include' })
        fetchSpy.mockRestore()
    })

    test('서버의 오류를 ApiError 로 던진다', async () => {
        respond = () => Response.json({ success: false, error: { code: 'AI_PROVIDER_NOT_CONNECTED', message: '연결이 없다' } }, { status: 400 })

        await expect(clientFetch(createUrl('/api/ai/providers'), okSchema)).rejects.toMatchObject({
            code: 'AI_PROVIDER_NOT_CONNECTED',
            message: '연결이 없다',
            status: 400,
        })
    })

    test('본문을 읽는 중에 취소하면 AbortError 가 남는다', async () => {
        respond = createStalledResponse
        const controller = new AbortController()
        const response = await sendBrowserRequest(createUrl('/api/slow'), { signal: controller.signal })
        const pending = response.text()
        controller.abort()
        await expect(pending).rejects.toMatchObject({ name: 'AbortError' })

        const other = new AbortController()
        const request = clientFetch(createUrl('/api/slow'), okSchema, { signal: other.signal })
        setTimeout(() => other.abort(), 100)
        await expect(request).rejects.toMatchObject({ name: 'AbortError' })
    })
})

describe('fetchHub', () => {
    afterEach(() => {
        delete process.env.NEXT_PUBLIC_HUB_API_URL
    })

    test('hub 의 공개 주소에 경로와 쿼리를 붙여 읽는다', async () => {
        process.env.NEXT_PUBLIC_HUB_API_URL = server.url.origin
        respond = (request) => Response.json({ success: true, data: request.url })

        expect(await fetchHub('/api/blog/comments', okSchema, { postId: 3 })).toBe(createUrl('/api/blog/comments?postId=3'))
    })
})

describe('sendBrowserRequest', () => {
    test('연결 실패는 NETWORK 와 상태 0 이다', async () => {
        await expect(sendBrowserRequest(CLOSED_URL)).rejects.toMatchObject({ name: 'ApiError', code: 'NETWORK', status: 0 })
    })

    test('연결 중에 취소하면 AbortError 가 남는다', async () => {
        respond = () => new Promise<Response>(() => {})
        const controller = new AbortController()
        const request = sendBrowserRequest(createUrl('/api/never'), { signal: controller.signal })
        controller.abort()

        await expect(request).rejects.toMatchObject({ name: 'AbortError' })
    })

    test('실패 상태는 던지지 않고 응답을 돌려준다', async () => {
        respond = () => new Response('no', { status: 500 })

        expect((await sendBrowserRequest(createUrl('/api/x'))).status).toBe(500)
    })
})
