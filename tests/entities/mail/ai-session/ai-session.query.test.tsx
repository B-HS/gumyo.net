import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import {
    aiSessionMessagesQueryOptions,
    aiSessionsQueryOptions,
    useCreateAiSession,
    useDeleteAiSession,
    useRefreshMailAiModels,
    useUpdateAiSession,
} from '@entities/mail/ai-session/ai-session.query'
import { MAIL_QUERY_KEY } from '@shared/mail/query/query-key'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const PAGE_SIZE = 100
const LIST_KEY = MAIL_QUERY_KEY.AI_SESSION.LIST('mail')

const session = {
    id: 's1',
    provider: 'codex',
    modelId: 'mock-code',
    title: '대화',
    featureKey: 'mail',
    lastMessageAt: null,
    createdAt: '2026-01-15T10:00:00Z',
}

const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

const createPageResponse = (data: unknown[], { page = 1, total = data.length } = {}) =>
    Response.json({ success: true, data, pagination: { page, limit: PAGE_SIZE, total, totalPages: Math.ceil(total / PAGE_SIZE) } })

const stubMessages = (total: number) =>
    stubHub(({ path }) => {
        const page = Number(new URLSearchParams(path.split('?')[1]).get('page'))
        const start = (page - 1) * PAGE_SIZE
        const messages = Array.from({ length: Math.min(PAGE_SIZE, total - start) }, (_, index) => ({
            id: start + index + 1,
            role: 'user',
            content: `m${start + index + 1}`,
        }))
        return createPageResponse(messages, { page, total })
    })

afterEach(() => {
    mock.restore()
})

describe('대화 목록', () => {
    test('featureKey 의 대화를 50개까지 읽는다', async () => {
        const calls = stubHub(() => createPageResponse([{ ...session, promptIds: null }]))
        const { result } = renderHook(() => useQuery(aiSessionsQueryOptions('mail')), { wrapper: createQueryWrapper(createQueryClient()) })

        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect(result.current.data).toEqual([{ ...session, provider: 'codex' }])
        expect(calls.map(({ path }) => path)).toEqual(['/api/ai/sessions?featureKey=mail&limit=50'])
    })
})

describe('대화의 메시지', () => {
    test.each([
        [1, ['1'], 1, 1],
        [150, ['1', '2'], 1, 150],
        [230, ['1', '2', '3'], 101, 130],
    ])('%i개면 마지막 두 쪽을 이어 붙인다', async (total, pages, firstId, count) => {
        const calls = stubMessages(total)
        const messages = await createQueryClient().fetchQuery(aiSessionMessagesQueryOptions('s1'))

        expect(calls.map(({ path }) => path)).toEqual(pages.map((page) => `/api/ai/sessions/s1/messages?limit=100&page=${page}`))
        expect(messages).toHaveLength(count)
        expect([messages[0]?.id, messages.at(-1)?.id]).toEqual([firstId, total])
    })

    test('경로를 바꾸는 id 는 보내지 않는다', async () => {
        const calls = stubMessages(1)

        await expect(createQueryClient().fetchQuery(aiSessionMessagesQueryOptions('..'))).rejects.toThrow()
        expect(calls).toEqual([])
    })
})

describe('대화 바꾸기', () => {
    const renderMutations = () => {
        const queryClient = createQueryClient()
        queryClient.setQueryData<unknown>(LIST_KEY, [])
        const { result } = renderHook(() => ({ create: useCreateAiSession(), update: useUpdateAiSession(), remove: useDeleteAiSession('mail') }), {
            wrapper: createQueryWrapper(queryClient),
        })
        return { result, isListInvalidated: () => queryClient.getQueryState(LIST_KEY)?.isInvalidated }
    }

    test('만들면 만든 대화를 돌려주고 목록을 다시 읽게 한다', async () => {
        const calls = stubHub(() => createDataResponse(session))
        const { result, isListInvalidated } = renderMutations()
        const input = { provider: 'codex' as const, modelId: 'mock-code', featureKey: 'mail', title: '대화' }

        const created = await act(() => result.current.create.mutateAsync(input))
        expect(created.id).toBe('s1')
        expect(calls).toMatchObject([{ method: 'POST', path: '/api/ai/sessions', body: input }])
        expect(isListInvalidated()).toBe(true)
    })

    test('이름을 바꾸면 바뀐 값만 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(session))
        const { result, isListInvalidated } = renderMutations()

        await act(() => result.current.update.mutateAsync({ sessionId: 's1', title: '새 이름' }))
        expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
            { method: 'PATCH', path: '/api/ai/sessions/s1', body: { title: '새 이름' } },
        ])
        expect(isListInvalidated()).toBe(true)
    })

    test('지우면 그 대화만 지우고 목록을 다시 읽게 한다', async () => {
        const calls = stubHub(() => createDataResponse({ deleted: true }))
        const { result, isListInvalidated } = renderMutations()

        await act(() => result.current.remove.mutateAsync('s1'))
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['DELETE', '/api/ai/sessions/s1']])
        expect(isListInvalidated()).toBe(true)
    })

    test('지우지 못하면 hub 의 오류로 실패하고 목록을 그대로 둔다', async () => {
        stubHub(() => createErrorResponse(404, 'AI_SESSION_NOT_FOUND', '세션을 찾을 수 없습니다'))
        const { result, isListInvalidated } = renderMutations()

        const failure = await act(() => result.current.remove.mutateAsync('s1').catch((error: unknown) => error))
        expect(failure).toMatchObject({ code: 'AI_SESSION_NOT_FOUND', status: 404 })
        expect(isListInvalidated()).toBe(false)
    })
})

describe('모델 갱신', () => {
    test('POST 로 갱신하고 그 제공자의 모델을 다시 읽게 한다', async () => {
        const calls = stubHub(() => createDataResponse([]))
        const queryClient = createQueryClient()
        queryClient.setQueryData<unknown>(QUERY_KEY.AI.MODELS('codex'), [])
        const { result } = renderHook(() => useRefreshMailAiModels(), { wrapper: createQueryWrapper(queryClient) })

        await act(() => result.current.mutateAsync('codex'))
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['POST', '/api/ai/codex/models/refresh']])
        expect(queryClient.getQueryState(QUERY_KEY.AI.MODELS('codex'))?.isInvalidated).toBe(true)
    })
})
