import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { getAiModels, getAiProviders, refreshAiModels, streamAiChat } from '@entities/ai/ai.api'
import { parseSseFrame, STREAM_INTERRUPTED_CODE } from '@shared/api/event-stream'
import { stubHub } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

type HubCall = { method: string; path: string; accept: string | null; body: string }

const PROVIDER = {
    id: 7,
    provider: 'ollama',
    authType: 'api_key',
    status: 'active',
    statusDetail: null,
    displayName: 'Ollama',
    lastUsedAt: null,
    lastRefreshedAt: null,
    modelsFetchedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
} as const

const calls: HubCall[] = []
let respond: () => Response = () => Response.json({ success: true, data: [] })
let server: ReturnType<typeof Bun.serve>

const createEventStream = (chunks: readonly string[], { isOpen = false } = {}) => {
    const encoder = new TextEncoder()
    const body = new ReadableStream<Uint8Array>({
        start: (controller) => {
            chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)))
            if (!isOpen) controller.close()
        },
    })
    return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } })
}

const createOpenStream = (chunks: readonly Uint8Array[], cancel: (reason: unknown) => void | Promise<void> = () => undefined) => {
    const body = new ReadableStream<Uint8Array>({ start: (controller) => chunks.forEach((chunk) => controller.enqueue(chunk)), cancel })
    return new Response(body, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } })
}

const DONE_FRAME = 'event: done\ndata: {"content":"안녕","modelId":"m"}\n\n'

beforeAll(async () => {
    await withoutDom()
    server = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        fetch: async (request) => {
            const { pathname } = new URL(request.url)
            calls.push({ method: request.method, path: pathname, accept: request.headers.get('Accept'), body: await request.text() })
            return respond()
        },
    })
})

beforeEach(() => {
    process.env.NEXT_PUBLIC_HUB_API_URL = server.url.origin
    calls.length = 0
})

afterEach(() => {
    mock.restore()
    delete process.env.NEXT_PUBLIC_HUB_API_URL
})

afterAll(() => server.stop(true))

describe('parseSseFrame', () => {
    test.each([
        ['event 와 data 를 분리한다', 'event: delta\ndata: {"text":"hi"}', { event: 'delta', data: '{"text":"hi"}' }],
        ['event 가 없으면 message 로 본다', 'data: {"text":"hi"}', { event: 'message', data: '{"text":"hi"}' }],
        ['여러 data 줄은 개행으로 합친다', 'event: delta\ndata: a\ndata: b', { event: 'delta', data: 'a\nb' }],
        ['data 가 없으면 null 이다', ': keep-alive comment', null],
    ])('%s', (_name, frame, expected) => {
        expect(parseSseFrame(frame)).toEqual(expected)
    })
})

describe('제공자와 모델', () => {
    test('providers 경로를 세션 쿠키와 함께 조회한다', async () => {
        const fetchSpy = spyOn(globalThis, 'fetch')
        respond = () => Response.json({ success: true, data: [{ ...PROVIDER, isDefault: true }] })

        expect(await getAiProviders()).toEqual([PROVIDER])
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['GET', '/api/ai/providers']])
        expect(fetchSpy.mock.lastCall?.[1]?.credentials).toBe('include')
        fetchSpy.mockRestore()
    })

    test('provider 별 models 경로를 조회한다', async () => {
        respond = () => Response.json({ success: true, data: [{ id: 1, modelId: 'llama3', displayName: 'Llama 3' }] })

        expect(await getAiModels('ollama')).toEqual([{ modelId: 'llama3', displayName: 'Llama 3' }])
        expect(calls[0]?.path).toBe('/api/ai/ollama/models')
    })

    test('refresh 는 models/refresh 경로에 POST 로 호출한다', async () => {
        respond = () => Response.json({ success: true, data: [] })

        expect(await refreshAiModels('codex')).toBeUndefined()
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['POST', '/api/ai/codex/models/refresh']])
    })

    test.each(['', '.', '..'])('제공자가 %p 이면 요청하지 않는다', async (provider) => {
        await expect(getAiModels(provider)).rejects.toBeInstanceOf(z.ZodError)
        await expect(refreshAiModels(provider)).rejects.toBeInstanceOf(z.ZodError)
        expect(calls).toEqual([])
    })

    test('실패하면 hub 의 코드와 문구를 던진다', async () => {
        respond = () => Response.json({ success: false, error: { code: 'AI_REAUTH_REQUIRED', message: '재인증이 필요합니다' } }, { status: 401 })
        const failure = { name: 'ApiError', code: 'AI_REAUTH_REQUIRED', message: '재인증이 필요합니다', status: 401 }

        await expect(getAiProviders()).rejects.toMatchObject(failure)
        await expect(getAiModels('codex')).rejects.toMatchObject(failure)
        await expect(refreshAiModels('codex')).rejects.toMatchObject(failure)
    })

    test('봉투가 없는 응답을 거절한다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        respond = () => Response.json([{ modelId: 'llama3', displayName: 'Llama 3' }])

        await expect(getAiModels('ollama')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        consoleError.mockRestore()
    })
})

describe('streamAiChat', () => {
    const request = {
        provider: 'anthropic',
        modelId: 'claude-sonnet-4-5',
        messages: [{ role: 'user' as const, content: '내일 일정 알려줘' }],
        featureKey: 'calendar',
    }

    const ask = async (signal = new AbortController().signal) => {
        const received: string[] = []
        const error = await streamAiChat(request, { signal, onDelta: (text) => received.push(text) }).catch((reason: unknown) => reason)
        return { received, error }
    }

    test('completions/stream 에 provider, modelId, messages, featureKey 를 POST 한다', async () => {
        respond = () => createEventStream([DONE_FRAME])

        expect((await ask()).error).toBeUndefined()
        expect(calls.map(({ body, ...call }) => ({ ...call, body: JSON.parse(body) }))).toEqual([
            { method: 'POST', path: '/api/ai/completions/stream', accept: 'text/event-stream', body: request },
        ])
    })

    test('delta 이벤트의 text 를 순서대로 전달하고 done 에서 종료한다', async () => {
        respond = () =>
            createEventStream([
                'event: delta\ndata: {"text":"안"}\n\n: keep-alive\n\n',
                `event: delta\ndata: {"text":"녕"}\n\n${DONE_FRAME}`,
                'event: delta\ndata: {"text":"done 이후는 무시"}\n\n',
            ])

        expect(await ask()).toEqual({ received: ['안', '녕'], error: undefined })
    })

    test('한 글자와 한 이벤트가 여러 조각으로 나뉘어 와도 합친다', async () => {
        const bytes = new TextEncoder().encode(`event: delta\ndata: {"text":"일정"}\n\n${DONE_FRAME}`)
        stubHub(() => createOpenStream(Array.from(bytes, (byte) => new Uint8Array([byte]))))

        expect(await ask()).toEqual({ received: ['일정'], error: undefined })
    })

    test('도중의 error 이벤트는 hub 의 코드와 문구를 담아 던진다', async () => {
        respond = () =>
            createEventStream(['event: delta\ndata: {"text":"안"}\n\nevent: error\ndata: {"code":"AI_PROVIDER_ERROR","message":"호출 실패"}\n\n'])

        const { received, error } = await ask()
        expect(received).toEqual(['안'])
        expect(error).toMatchObject({ name: 'ApiError', code: 'AI_PROVIDER_ERROR', message: '호출 실패' })
    })

    test('스트림을 열기 전의 오류도 hub 의 코드로 던진다', async () => {
        respond = () => Response.json({ success: false, error: { code: 'AI_PROVIDER_NOT_FOUND', message: '연결이 없습니다' } }, { status: 404 })
        expect((await ask()).error).toMatchObject({ code: 'AI_PROVIDER_NOT_FOUND', message: '연결이 없습니다', status: 404 })

        respond = () => new Response('server exploded', { status: 502, headers: { 'Content-Type': 'text/plain' } })
        expect((await ask()).error).toMatchObject({ code: 'SERVICE_UNAVAILABLE', status: 502 })
    })

    test('스트림이 아닌 200 응답은 답변으로 보지 않는다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        respond = () => Response.json({ success: true, data: { content: '안녕' } })

        expect((await ask()).error).toMatchObject({ code: 'INVALID_RESPONSE' })
        consoleError.mockRestore()
    })

    test('done 없이 연결이 끝나면 잘린 답변으로 보고 던진다', async () => {
        respond = () => createEventStream(['event: delta\ndata: {"text":"안"}\n\n'])

        const { received, error } = await ask()
        expect(received).toEqual(['안'])
        expect(error).toMatchObject({ name: 'ApiError', code: STREAM_INTERRUPTED_CODE, status: 0 })
    })

    test.each(['event: delta\ndata: {"txt":"안"}\n\n', 'event: delta\ndata: 안\n\n', 'event: error\ndata: {}\n\n'])(
        '계약과 다른 이벤트를 조용히 건너뛰지 않는다: %p',
        async (frame) => {
            respond = () => createEventStream([frame, DONE_FRAME])

            expect((await ask()).error).toMatchObject({ code: 'INVALID_RESPONSE' })
        },
    )

    test('답변 도중에 중지하면 AbortError 가 남고 그 뒤의 글을 전달하지 않는다', async () => {
        respond = () => createEventStream(['event: delta\ndata: {"text":"안"}\n\nevent: delta\ndata: {"text":"녕"}\n\n'], { isOpen: true })
        const controller = new AbortController()
        const received: string[] = []
        const answer = streamAiChat(request, {
            signal: controller.signal,
            onDelta: (text) => {
                received.push(text)
                controller.abort()
            },
        })

        await expect(answer).rejects.toMatchObject({ name: 'AbortError' })
        expect(received).toEqual(['안'])
    })

    test('첫 글자를 기다리는 동안 중지하면 요청을 끊고 AbortError 로 끝난다', async () => {
        const calls = stubHub(
            ({ init }) => new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
        )
        const controller = new AbortController()
        const answer = ask(controller.signal)

        controller.abort()
        expect(calls.map(({ init }) => init.signal?.aborted)).toEqual([true])
        expect(await answer).toMatchObject({ received: [], error: { name: 'AbortError' } })
    })

    describe('연결 닫기', () => {
        const encodeFrame = (frame: string) => [new TextEncoder().encode(frame)]
        const deltaFrame = 'event: delta\ndata: {"text":"안"}\n\n'

        test.each([
            ['계약과 다른 delta', 'event: delta\ndata: {"txt":"안"}\n\n', { code: 'INVALID_RESPONSE' }],
            ['error 이벤트', 'event: error\ndata: {"code":"AI_PROVIDER_ERROR","message":"호출 실패"}\n\n', { code: 'AI_PROVIDER_ERROR' }],
        ])('%s 뒤에 스트림을 취소한다', async (_name, frame, failure) => {
            const cancel = mock()
            stubHub(() => createOpenStream(encodeFrame(frame), cancel))

            expect((await ask()).error).toMatchObject(failure)
            expect(cancel).toHaveBeenCalledTimes(1)
        })

        test('done 을 받으면 스트림을 취소한다', async () => {
            const cancel = mock()
            stubHub(() => createOpenStream(encodeFrame(DONE_FRAME), cancel))

            expect((await ask()).error).toBeUndefined()
            expect(cancel).toHaveBeenCalledTimes(1)
        })

        test.each([
            ['취소가 실패해도', () => Promise.reject(new Error('cancel failed'))],
            ['취소가 끝나지 않아도', () => new Promise<void>(() => {})],
        ])('onDelta 가 던지면 스트림을 취소하고, %s 그 오류를 그대로 던진다', async (_name, settleCancel) => {
            const cancel = mock(settleCancel)
            const failure = new Error('화면 오류')
            stubHub(() => createOpenStream(encodeFrame(deltaFrame), cancel))
            const answer = streamAiChat(request, {
                signal: new AbortController().signal,
                onDelta: () => {
                    throw failure
                },
            })

            await expect(answer).rejects.toBe(failure)
            expect(cancel).toHaveBeenCalledTimes(1)
        })
    })

    test('보내기 전에 중지해도 AbortError 다', async () => {
        expect((await ask(AbortSignal.abort())).error).toMatchObject({ name: 'AbortError' })
    })

    test('연결하지 못하면 NETWORK 다', async () => {
        process.env.NEXT_PUBLIC_HUB_API_URL = 'http://127.0.0.1:1'

        expect((await ask()).error).toMatchObject({ code: 'NETWORK', status: 0 })
    })
})
