import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { focusManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const ADMIN = { ...USER, role: 'admin' }
const LONG_RETRY_DELAY_MS = 60_000

const respond = mock<(path: string, body: unknown) => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))

const { sessionQueryOptions, useViewer } = await import('@entities/auth/session.query')

const respondWith = (session: unknown) => respond.mockImplementation(async () => Response.json(session))
const respondWithFailure = () => respond.mockImplementation(async () => Response.json({ message: 'down' }, { status: 500 }))

const createQueryClient = (retryDelay = 0) => new QueryClient({ defaultOptions: { queries: { retryDelay } } })

const renderViewer = (queryClient = createQueryClient()) => renderHook(() => useViewer(), { wrapper: createQueryWrapper(queryClient) }).result

const returnToWindow = () =>
    act(async () => {
        focusManager.setFocused(false)
        focusManager.setFocused(true)
    })

beforeEach(() => {
    respond.mockReset()
})

afterEach(() => focusManager.setFocused(undefined))

describe('useViewer 의 상태', () => {
    test.each<[string, unknown, ReturnType<typeof useViewer>]>([
        ['로그인하지 않으면', null, { status: 'guest', user: null }],
        ['일반 사용자는', { user: USER }, { status: 'user', user: USER }],
        ['역할이 없는 사용자는', { user: { ...USER, role: null } }, { status: 'user', user: { ...USER, role: null } }],
        ['관리자는', { user: ADMIN }, { status: 'admin', user: ADMIN }],
    ])('%s 응답을 기다린 뒤 정해진다', async (_name, session, viewer) => {
        respondWith(session)
        const result = renderViewer()
        expect(result.current).toEqual({ status: 'pending', user: null })

        await waitFor(() => expect(result.current).toEqual(viewer))
        expect(respond.mock.calls).toEqual([['/api/auth/get-session', null]])
    })

    test('응답이 먼저 와 있어도 hydration 이 끝난 뒤에 바뀐다', () => {
        const queryClient = createQueryClient()
        queryClient.setQueryData(sessionQueryOptions().queryKey, { user: USER, permissions: {} })
        const statuses: string[] = []

        renderHook(() => statuses.push(useViewer().status), { wrapper: createQueryWrapper(queryClient), hydrate: true })

        expect(statuses).toEqual(['pending', 'user'])
    })

    test('응답이 계약과 다르면 guest 다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => undefined)
        respondWith({ user: { id: 1 } })
        const result = renderViewer()

        await waitFor(() => expect(result.current.status).toBe('guest'))
        expect(logError).toHaveBeenCalledTimes(1)
        logError.mockRestore()
    })
})

describe('세션 요청의 실패', () => {
    test('한 번 실패하면 재시도를 기다리지 않고 guest 다', async () => {
        respondWithFailure()
        const result = renderViewer(createQueryClient(LONG_RETRY_DELAY_MS))

        await waitFor(() => expect(result.current).toEqual({ status: 'guest', user: null }))
        expect(respond).toHaveBeenCalledTimes(1)
    })

    test('연결이 끊겨도 같고 재시도는 한 번이다', async () => {
        respond.mockRejectedValue(new TypeError('Failed to fetch'))
        const queryClient = createQueryClient()
        const result = renderViewer(queryClient)

        await waitFor(() => expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.status).toBe('error'))
        expect(result.current.status).toBe('guest')
        expect(respond).toHaveBeenCalledTimes(2)
    })

    test('재시도가 성공하면 사용자가 보인다', async () => {
        respond.mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(Response.json({ user: USER }))
        const result = renderViewer()

        await waitFor(() => expect(result.current).toEqual({ status: 'user', user: USER }))
    })

    test('실패한 뒤 다시 읽는 동안 pending 으로 돌아가지 않는다', async () => {
        respondWithFailure()
        const queryClient = createQueryClient()
        const statuses: string[] = []
        renderHook(() => statuses.push(useViewer().status), { wrapper: createQueryWrapper(queryClient) })
        await waitFor(() => expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.status).toBe('error'))

        const failedRenderCount = statuses.length

        respond.mockImplementation(() => new Promise(() => undefined))
        await returnToWindow()
        await waitFor(() => expect(statuses.length).toBeGreaterThan(failedRenderCount))

        expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.status).toBe('pending')
        expect(statuses.slice(failedRenderCount)).not.toContain('pending')
    })

    test('로그인한 화면은 다시 읽기가 실패해도 그대로다', async () => {
        respondWith({ user: USER })
        const queryClient = createQueryClient()
        const result = renderViewer(queryClient)
        await waitFor(() => expect(result.current.status).toBe('user'))

        respondWithFailure()
        await returnToWindow()
        await waitFor(() => expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.status).toBe('error'))

        expect(result.current).toEqual({ status: 'user', user: USER })
    })
})

describe('다시 읽는 때', () => {
    test('유효 시간 안에는 다른 화면이 같은 결과를 쓴다', async () => {
        respondWith({ user: USER })
        const queryClient = createQueryClient()
        const first = renderViewer(queryClient)
        await waitFor(() => expect(first.current.status).toBe('user'))

        expect(renderViewer(queryClient).current.status).toBe('user')
        expect(sessionQueryOptions().staleTime).toBe(300_000)
        expect(respond).toHaveBeenCalledTimes(1)
    })

    test('다른 탭에서 로그아웃하고 돌아오면 유효 시간 안이어도 guest 다', async () => {
        respondWith({ user: USER })
        const result = renderViewer()
        await waitFor(() => expect(result.current.status).toBe('user'))

        respondWith(null)
        await returnToWindow()

        await waitFor(() => expect(result.current).toEqual({ status: 'guest', user: null }))
    })

    test('이름을 저장하고 세션 조회를 무효화하면 새 이름이 보인다', async () => {
        respondWith({ user: USER })
        const queryClient = createQueryClient()
        const result = renderViewer(queryClient)
        await waitFor(() => expect(result.current.status).toBe('user'))

        respondWith({ user: { ...USER, name: '김철수' } })
        await act(() => queryClient.invalidateQueries({ queryKey: QUERY_KEY.AUTH.SESSION }))

        await waitFor(() => expect(result.current.user?.name).toBe('김철수'))
    })
})
