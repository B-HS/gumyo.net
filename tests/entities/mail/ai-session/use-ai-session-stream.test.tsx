import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { AiChatTurn } from '@entities/mail/ai-session/ai-session.schema'
import { useAiSessionStream } from '@entities/mail/ai-session/use-ai-session-stream'
import { MAIL_QUERY_KEY } from '@shared/mail/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const STREAM_HEADERS = { 'Content-Type': 'text/event-stream; charset=utf-8' }
const FAILURE_EVENT = 'event: error\ndata: {"code":"AI_COMPLETION_FAILED","message":"boom"}\n\n'

const question = { sessionId: 'sess-1', modelId: 'mock-large', content: 'hi', featureKey: 'mail', buildContext: async () => 'CTX' }

const savedTurns: AiChatTurn[] = [
    { role: 'user', content: 'B question' },
    { role: 'assistant', content: 'B answer' },
]

const deltaEvent = (text: string) => `event: delta\ndata: ${JSON.stringify({ text })}\n\n`
const doneEvent = (content: string) => `event: done\ndata: ${JSON.stringify({ id: 1, content, modelId: 'mock-large', durationMs: 120 })}\n\n`

const createStream = (chunks: string[], onStart: (controller: ReadableStreamDefaultController<Uint8Array>) => void) =>
    new ReadableStream<Uint8Array>({
        start: (controller) => {
            chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)))
            onStart(controller)
        },
    })

const createAnswer = (...chunks: string[]) =>
    new Response(
        createStream(chunks, (controller) => controller.close()),
        { headers: STREAM_HEADERS },
    )

const createOpenAnswer = ({ init }: HubCall, ...chunks: string[]) =>
    new Response(
        createStream(chunks, (controller) =>
            init.signal?.addEventListener('abort', () => controller.error(new DOMException('Aborted', 'AbortError'))),
        ),
        { headers: STREAM_HEADERS },
    )

const renderStream = (queryClient = new QueryClient()) => renderHook(() => useAiSessionStream(), { wrapper: createQueryWrapper(queryClient) }).result

const startSending = async (result: ReturnType<typeof renderStream>, params: Parameters<typeof result.current.send>[0] = question) => {
    const { promise, resolve } = Promise.withResolvers<boolean>()
    await act(async () => {
        result.current.send(params).then(resolve)
    })
    return promise
}

afterEach(() => {
    mock.restore()
})

describe('질문 보내기', () => {
    test('질문, 자료, 모델만 보낸다', async () => {
        const calls = stubHub(() => createAnswer(doneEvent('')))
        const result = renderStream()

        await act(() => result.current.send(question))
        expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
            { method: 'POST', path: '/api/ai/sessions/sess-1/messages/stream', body: { content: 'hi', context: 'CTX', modelId: 'mock-large' } },
        ])
    })

    test('자료를 만드는 동안 질문을 먼저 보이고, 그때 중지하면 보내지 않는다', async () => {
        const calls = stubHub(() => createAnswer(doneEvent('ok')))
        const context = Promise.withResolvers<string>()
        const result = renderStream()
        const { promise, resolve } = Promise.withResolvers<boolean>()

        act(() => {
            result.current.send({ ...question, buildContext: () => context.promise }).then(resolve)
        })
        expect(result.current.turns[0]).toEqual({ role: 'user', content: 'hi' })

        await act(async () => {
            result.current.stop()
            context.resolve('CTX')
            await promise
        })
        expect(calls).toEqual([])
        expect(result.current).toMatchObject({ status: 'idle', turns: [], error: null })
    })

    test('답변을 받는 동안에는 새 질문을 보내지 않는다', async () => {
        const calls = stubHub((call) => createOpenAnswer(call))
        const result = renderStream()

        act(() => {
            result.current.send(question)
        })
        await act(() => result.current.send({ ...question, content: 'second' }))
        await waitFor(() => expect(calls).toHaveLength(1))
        expect(result.current.turns.map(({ content }) => content)).toEqual(['hi', ''])
        act(() => result.current.reset())
    })
})

describe('답변 받기', () => {
    test.each([
        ['조각을 이어 붙인다', [deltaEvent('Hello'), deltaEvent(' world'), doneEvent('')], 'Hello world'],
        ['done 의 본문을 최종 답변으로 쓴다', [deltaEvent('Hel'), doneEvent('Hello final')], 'Hello final'],
        ['나뉘어 온 이벤트를 합친다', ['event: delta\nda', `ta: {"text":"Hi"}\n\n${doneEvent('')}`], 'Hi'],
        ['CRLF 가 나뉘어 와도 읽는다', ['event: delta\r', '\ndata: {"text":"Hi"}\r\n\r', `\n${doneEvent('').replaceAll('\n', '\r\n')}`], 'Hi'],
    ])('%s', async (_name, chunks, answer) => {
        stubHub(() => createAnswer(...chunks))
        const result = renderStream()

        await act(() => result.current.send(question))
        expect(result.current).toMatchObject({ status: 'idle', error: null })
        expect(result.current.turns).toEqual([
            { role: 'user', content: 'hi' },
            { role: 'assistant', content: answer },
        ])
    })

    test('끝나면 그 대화의 메시지와 목록을 다시 읽게 한다', async () => {
        stubHub(() => createAnswer(doneEvent('ok')))
        const queryClient = new QueryClient()
        const queryKeys = [MAIL_QUERY_KEY.AI_SESSION.MESSAGES('sess-1'), MAIL_QUERY_KEY.AI_SESSION.LIST('mail')]
        queryKeys.forEach((queryKey) => queryClient.setQueryData<unknown>(queryKey, []))
        const result = renderStream(queryClient)

        await act(() => result.current.send(question))
        expect(queryKeys.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual([true, true])
    })
})

describe('실패', () => {
    test.each([
        ['스트림의 error 이벤트', () => createAnswer(FAILURE_EVENT), { code: 'AI_COMPLETION_FAILED', message: 'boom' }],
        [
            '시작 전의 오류',
            () => createErrorResponse(400, 'AI_PROVIDER_NOT_CONFIGURED', 'no key'),
            { code: 'AI_PROVIDER_NOT_CONFIGURED', message: 'no key' },
        ],
        [
            '검증 오류의 배열',
            () => Response.json({ success: false, error: [{ message: 'Too big' }] }, { status: 400 }),
            { code: 'VALIDATION_ERROR', message: null },
        ],
        ['done 없이 끝난 스트림', () => createAnswer(), { code: 'AI_STREAM_INTERRUPTED', message: null }],
    ])('%s 는 질문만 남기고 오류로 끝난다', async (_name, respond, error) => {
        stubHub(respond)
        const result = renderStream()

        await act(() => result.current.send(question))
        expect(result.current).toMatchObject({ status: 'error', error, turns: [{ role: 'user', content: 'hi' }] })
        expect(result.current.turns).toHaveLength(1)
    })

    test('형식이 다른 이벤트는 문구 없는 오류다', async () => {
        spyOn(console, 'error').mockImplementation(() => undefined)
        stubHub(() => createAnswer('event: delta\ndata: {"txt":"x"}\n\n'))
        const result = renderStream()

        await act(() => result.current.send(question))
        expect(result.current.error).toEqual({ code: 'INVALID_RESPONSE', message: null })
    })

    test('retry 는 마지막 질문을 한 번만 남기고 다시 보낸다', async () => {
        const answers = [createAnswer(FAILURE_EVENT), createAnswer(doneEvent('recovered'))]
        const calls = stubHub(() => answers.shift() ?? createAnswer())
        const result = renderStream()

        await act(() => result.current.send(question))
        await act(() => result.current.retry())
        expect(calls).toHaveLength(2)
        expect(result.current).toMatchObject({ status: 'idle', error: null })
        expect(result.current.turns).toEqual([
            { role: 'user', content: 'hi' },
            { role: 'assistant', content: 'recovered' },
        ])
    })
})

describe('중지와 대화 바꾸기', () => {
    test.each([
        ['첫 글자 전에', []],
        ['답변 도중에', [deltaEvent('partial')]],
    ])('%s 중지하면 질문과 답변을 함께 지운다', async (_name, chunks) => {
        stubHub((call) => createOpenAnswer(call, ...chunks))
        const result = renderStream()
        const sending = startSending(result)
        await waitFor(() => expect(result.current.turns[1]?.content).toBe(chunks.length === 0 ? '' : 'partial'))

        await act(async () => {
            result.current.stop()
            await sending
        })
        expect(result.current).toMatchObject({ status: 'idle', turns: [], error: null })
    })

    test('받는 중에 다른 대화를 열면 끊긴 답변이 그 대화를 건드리지 않는다', async () => {
        stubHub((call) => createOpenAnswer(call))
        const result = renderStream()
        const sending = startSending(result)
        await waitFor(() => expect(result.current.status).toBe('streaming'))

        await act(async () => {
            result.current.hydrate(savedTurns)
            await sending
        })
        expect(result.current).toMatchObject({ status: 'idle', turns: savedTurns, error: null })
    })

    test('다른 대화를 연 뒤의 retry 는 앞 대화의 질문을 보내지 않는다', async () => {
        const calls = stubHub(() => createAnswer(FAILURE_EVENT))
        const result = renderStream()

        await act(() => result.current.send(question))
        act(() => result.current.hydrate(savedTurns))
        await act(() => result.current.retry())
        expect(calls).toHaveLength(1)
        expect(result.current.turns).toEqual(savedTurns)
    })

    test('retry 에 질문을 주면 마지막 답변을 다시 만든다', async () => {
        const calls = stubHub(() => createAnswer(doneEvent('again')))
        const result = renderStream()

        act(() => result.current.hydrate(savedTurns))
        await act(() => result.current.retry({ ...question, sessionId: 'sess-b', content: 'B question' }))
        expect(calls.map(({ path }) => path)).toEqual(['/api/ai/sessions/sess-b/messages/stream'])
        expect(result.current.turns).toEqual([
            { role: 'user', content: 'B question' },
            { role: 'assistant', content: 'again' },
        ])
    })

    test('reset 은 대화를 비운다', async () => {
        stubHub(() => createAnswer(doneEvent('x')))
        const result = renderStream()

        await act(() => result.current.send(question))
        act(() => result.current.reset())
        expect(result.current).toMatchObject({ status: 'idle', turns: [], error: null })
    })
})
