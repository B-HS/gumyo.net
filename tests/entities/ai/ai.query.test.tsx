import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, onlineManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import * as aiApi from '@entities/ai/ai.api'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { ApiError } from '@shared/api/api-error'
import { STREAM_INTERRUPTED_CODE } from '@shared/api/event-stream'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type StreamAiChatArguments = Parameters<typeof aiApi.streamAiChat>
type StreamCall = StreamAiChatArguments[1] & { request: StreamAiChatArguments[0]; answer: PromiseWithResolvers<void> }

const streams: StreamCall[] = []

mock.module('@entities/ai/ai.api', () => ({
    ...aiApi,
    streamAiChat: (...[request, { signal, onDelta }]: StreamAiChatArguments) => {
        const answer = Promise.withResolvers<void>()
        signal.addEventListener('abort', () => answer.reject(signal.reason))
        streams.push({ request, signal, onDelta, answer })
        return answer.promise
    },
}))

const { getAiErrorMessage, useAiChatStream, useConnectAiProvider, useDeleteAiProvider, useRefreshAiModels, useUpdateAiProvider } =
    await import('@entities/ai/ai.query')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 0 } } })
const createWrapper = (queryClient = createQueryClient()) => createQueryWrapper(queryClient)

beforeEach(() => {
    streams.length = 0
})

afterEach(() => {
    mock.restore()
    onlineManager.setOnline(true)
})

describe('조회', () => {
    test('기본 재시도가 있어도 두 조회는 다시 시도하지 않는다', async () => {
        const calls = stubHub(() => createErrorResponse(502, 'AI_PROVIDER_ERROR', '호출 실패'))
        const { result } = renderHook(() => [useQuery(aiProvidersQueryOptions()), useQuery(aiModelsQueryOptions('ollama'))], {
            wrapper: createWrapper(),
        })

        await waitFor(() => expect(result.current.every(({ isError }) => isError)).toBe(true))
        expect(calls.map(({ path }) => path).toSorted()).toEqual(['/api/ai/ollama/models', '/api/ai/providers'])
    })

    test('제공자가 정해지기 전에는 모델을 조회하지 않는다', async () => {
        const calls = stubHub(() => createDataResponse([]))
        const { result, rerender } = renderHook(({ provider }: { provider?: string }) => useQuery(aiModelsQueryOptions(provider)), {
            initialProps: {},
            wrapper: createWrapper(),
        })
        await act(async () => undefined)
        expect(calls).toEqual([])
        expect(result.current.fetchStatus).toBe('idle')

        rerender({ provider: 'ollama' })
        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect(calls.map(({ path }) => path)).toEqual(['/api/ai/ollama/models'])
    })
})

describe('useRefreshAiModels', () => {
    test('그 제공자의 목록을 다시 받은 뒤에 끝난다', async () => {
        const calls = stubHub(({ method }) =>
            createDataResponse(method === 'POST' ? [] : [{ modelId: `model-${calls.length}`, displayName: '모델' }]),
        )
        const queryClient = createQueryClient()
        const otherKeys = [aiProvidersQueryOptions().queryKey, aiModelsQueryOptions('openai').queryKey]
        otherKeys.forEach((queryKey) => queryClient.setQueryData<unknown>(queryKey, []))
        const { result } = renderHook(() => ({ models: useQuery(aiModelsQueryOptions('ollama')), refresh: useRefreshAiModels() }), {
            wrapper: createWrapper(queryClient),
        })
        await waitFor(() => expect(result.current.models.isSuccess).toBe(true))

        await act(() => result.current.refresh.mutateAsync('ollama'))
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['GET', '/api/ai/ollama/models'],
            ['POST', '/api/ai/ollama/models/refresh'],
            ['GET', '/api/ai/ollama/models'],
        ])
        expect(result.current.models.data?.map(({ modelId }) => modelId)).toEqual(['model-3'])
        expect(otherKeys.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual([false, false])
    })

    test('실패하면 hub 의 문구로 알린다', async () => {
        stubHub(() => createErrorResponse(502, 'AI_MODEL_FETCH_FAILED', 'AI 모델 목록 조회에 실패했습니다'))
        const { result } = renderHook(() => useRefreshAiModels(), { wrapper: createWrapper() })

        await act(async () => result.current.mutate('ollama'))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(showError.mock.calls).toEqual([['AI 모델 목록 조회에 실패했습니다']])
    })
})

describe('useRefreshAiModels 의 문구', () => {
    test('받은 문구로 성공과 실패를 알린다', async () => {
        let isRefused = false
        stubHub(() => (isRefused ? createErrorResponse(502, 'AI_MODEL_FETCH_FAILED', '실패') : createDataResponse([])))
        const { result } = renderHook(
            () => useRefreshAiModels({ successMessage: '更新しました。', toErrorMessage: () => '更新できませんでした。' }),
            {
                wrapper: createWrapper(),
            },
        )

        await act(async () => result.current.mutate('ollama'))
        await waitFor(() => expect(showSuccess.mock.calls).toEqual([['更新しました。']]))
        isRefused = true
        await act(async () => result.current.mutate('ollama'))
        await waitFor(() => expect(showError.mock.calls).toEqual([['更新できませんでした。']]))
    })

    test('문구가 없으면 실패를 알리지 않는다', async () => {
        stubHub(() => createErrorResponse(502, 'AI_MODEL_FETCH_FAILED', '실패'))
        const { result } = renderHook(() => useRefreshAiModels({ toErrorMessage: () => undefined }), { wrapper: createWrapper() })

        await act(async () => result.current.mutate('ollama'))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(showError).not.toHaveBeenCalled()
    })
})

describe('연결 바꾸기', () => {
    const connection = {
        id: 7,
        provider: 'ollama',
        authType: 'apikey',
        status: 'active',
        statusDetail: null,
        displayName: 'Ollama',
        lastUsedAt: null,
        createdAt: '2026-12-01T00:00:00.000Z',
    }
    const input = { provider: 'ollama' as const, credentials: { apiKey: 'test-key' } }

    test('연결하면 모든 AI 조회를 다시 읽고 자격증명을 남기지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(connection))
        const queryClient = createQueryClient()
        const { queryKey } = aiProvidersQueryOptions()
        queryClient.setQueryData(queryKey, [])
        const { result } = renderHook(() => useConnectAiProvider(), { wrapper: createWrapper(queryClient) })

        await act(() => result.current.connect(input))
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([['POST', '/api/ai/providers', input]])
        expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true)
        expect(showSuccess).toHaveBeenCalledTimes(1)
        await waitFor(() => expect(queryClient.getMutationCache().getAll()).toEqual([]))
    })

    test('자격증명이 거절되면 코드를 그대로 던지고, 알리지 않고, 자격증명을 남기지 않는다', async () => {
        stubHub(() => createErrorResponse(401, 'AI_CREDENTIALS_INVALID', 'AI 프로바이더 자격증명이 유효하지 않습니다'))
        const queryClient = createQueryClient()
        const { result } = renderHook(() => useConnectAiProvider(), { wrapper: createWrapper(queryClient) })

        const failure = await act(() => result.current.connect(input).catch((error: unknown) => error))
        expect(failure).toMatchObject({ code: 'AI_CREDENTIALS_INVALID', status: 401 })
        expect(getAiErrorMessage(failure)).toBe('AI 프로바이더 자격증명이 유효하지 않습니다')
        expect(showError).not.toHaveBeenCalled()
        await waitFor(() => expect(queryClient.getMutationCache().getAll()).toEqual([]))
    })

    test('바꾸기는 바뀐 값만 보내고, 삭제가 404 여도 목록을 다시 읽는다', async () => {
        const calls = stubHub(({ method }) =>
            method === 'PATCH' ? createDataResponse(connection) : createErrorResponse(404, 'AI_PROVIDER_NOT_FOUND', '연결을 찾을 수 없습니다'),
        )
        const queryClient = createQueryClient()
        const { queryKey } = aiProvidersQueryOptions()
        const { result } = renderHook(() => ({ update: useUpdateAiProvider(), remove: useDeleteAiProvider() }), {
            wrapper: createWrapper(queryClient),
        })

        await act(() => result.current.update.mutateAsync({ id: 7, status: 'disabled' }))
        expect(showSuccess.mock.calls).toEqual([['사용을 중지했습니다.']])

        queryClient.setQueryData(queryKey, [])
        await act(async () => result.current.remove.mutate(7))
        await waitFor(() => expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true))
        expect(showError.mock.calls).toEqual([['연결을 찾을 수 없습니다']])
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/ai/providers/7', { status: 'disabled' }],
            ['DELETE', '/api/ai/providers/7', undefined],
        ])
    })
})

describe('오프라인', () => {
    test('모델 갱신은 기다리지 않고 바로 실패한다', async () => {
        stubHub(() => Promise.reject(new TypeError('Failed to fetch')))
        const { result } = renderHook(() => useRefreshAiModels(), { wrapper: createWrapper() })

        onlineManager.setOnline(false)
        await act(async () => result.current.mutate('ollama'))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(showError.mock.calls).toEqual([['서버에 연결하지 못했습니다. 네트워크를 확인하세요.']])
    })
})

describe('useAiChatStream', () => {
    const question = { provider: 'ollama', modelId: 'llama3', messages: [{ role: 'user' as const, content: '안녕' }], onDelta: () => {} }

    test('답변을 받는 동안만 isStreaming 이 참이고 onDelta 는 요청 본문에 넣지 않는다', async () => {
        const { result } = renderHook(() => useAiChatStream())
        expect(result.current.isStreaming).toBe(false)

        let sending = Promise.resolve()
        act(() => {
            sending = result.current.send(question)
        })
        expect(result.current.isStreaming).toBe(true)
        expect(streams[0]?.request).toEqual({ provider: 'ollama', modelId: 'llama3', messages: question.messages })

        await act(async () => {
            streams[0]?.answer.resolve()
            await sending
        })
        expect(result.current.isStreaming).toBe(false)
    })

    test('답변 조각을 받은 순서대로 부른 쪽에 넘긴다', async () => {
        const onDelta = mock<(text: string) => void>()
        const { result } = renderHook(() => useAiChatStream())

        await act(async () => {
            const sending = result.current.send({ ...question, onDelta })
            streams[0]?.onDelta('안녕')
            streams[0]?.onDelta('하세요')
            streams[0]?.answer.resolve()
            await sending
        })

        expect(onDelta.mock.calls).toEqual([['안녕'], ['하세요']])
    })

    test('새 질문이 앞의 답변을 끊고, 앞의 것이 끝나도 새 답변은 계속 진행 중이다', async () => {
        const { result } = renderHook(() => useAiChatStream())
        let first: Promise<unknown> = Promise.resolve()
        let second = Promise.resolve()

        await act(async () => {
            first = result.current.send(question).catch((error: unknown) => error)
        })
        await act(async () => {
            second = result.current.send(question)
        })
        expect(await first).toMatchObject({ name: 'AbortError' })
        expect(result.current.isStreaming).toBe(true)
        expect(streams.map(({ signal }) => signal.aborted)).toEqual([true, false])

        await act(async () => {
            streams[1]?.answer.resolve()
            await second
        })
        expect(result.current.isStreaming).toBe(false)
    })

    test('중지하면 AbortError 로 끝나고 다음 질문을 보낼 수 있다', async () => {
        const { result } = renderHook(() => useAiChatStream())
        let sending: Promise<unknown> = Promise.resolve()
        await act(async () => {
            sending = result.current.send(question).catch((error: unknown) => error)
        })

        await act(async () => {
            result.current.cancel()
            await sending
        })
        expect(await sending).toMatchObject({ name: 'AbortError' })
        expect(result.current.isStreaming).toBe(false)
    })

    test('화면을 떠나면 답변을 끊는다', async () => {
        const { result, unmount } = renderHook(() => useAiChatStream())
        let sending: Promise<unknown> = Promise.resolve()
        await act(async () => {
            sending = result.current.send(question).catch((error: unknown) => error)
        })

        unmount()
        expect(streams[0]?.signal.aborted).toBe(true)
        expect(await sending).toMatchObject({ name: 'AbortError' })
    })
})

describe('getAiErrorMessage', () => {
    test.each([
        [new ApiError('UNAUTHORIZED', '인증이 필요합니다'), '로그인이 끊겼습니다. 다시 로그인하세요.'],
        [new ApiError('AI_REAUTH_REQUIRED', 'AI 프로바이더 재인증이 필요합니다', { status: 401 }), 'AI 프로바이더 재인증이 필요합니다'],
        [new ApiError('NETWORK'), '서버에 연결하지 못했습니다. 네트워크를 확인하세요.'],
        [new ApiError(STREAM_INTERRUPTED_CODE), '답변이 끝나기 전에 연결이 끊겼습니다.'],
        [new ApiError('INVALID_RESPONSE'), 'AI 요청에 실패했습니다. 잠시 후 다시 시도하세요.'],
        [new Error('boom'), 'AI 요청에 실패했습니다. 잠시 후 다시 시도하세요.'],
    ])('오류 코드를 보이지 않는다: %p', (error, message) => {
        expect(getAiErrorMessage(error)).toBe(message)
    })
})
