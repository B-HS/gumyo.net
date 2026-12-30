import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { onlineManager, QueryClient, type QueryKey } from '@tanstack/react-query'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'admin' }
const PUBLIC_KEY = ['posts']

const respondToSession = mock<() => Promise<Response>>()
const respondToSignOut = mock<() => Promise<Response>>()
const respond = (path: string) => (path === '/api/auth/sign-out' ? respondToSignOut() : respondToSession())

const client = createTestAuthClient(respond)

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: client }))

const { sessionQueryOptions, useViewer } = await import('@entities/auth/session.query')
const { useSignOut } = await import('@entities/auth/use-sign-out')

const { UnsavedChangesGuard } = await import('@shared/ui/unsaved-changes-guard')

const [onSignedOut, onError] = [mock(), mock()]

const createSignedInClient = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(sessionQueryOptions().queryKey, { user: USER, permissions: {} })
    queryClient.setQueryData(QUERY_KEY.VIEWER.IMAGES, ['image'])
    queryClient.setQueryData(QUERY_KEY.VIEWER.ADMIN_POST_COUNTS, { draft: 1 })
    queryClient.setQueryData(PUBLIC_KEY, ['post'])
    return queryClient
}

const renderSignOut = (queryClient: QueryClient, viewerQueryKeys: readonly QueryKey[] = [QUERY_KEY.VIEWER.ALL]) =>
    renderHook(() => ({ viewer: useViewer(), ...useSignOut({ client, viewerQueryKeys, onSignedOut, onError }) }), {
        wrapper: createQueryWrapper(queryClient),
    })

beforeEach(() => {
    respondToSession.mockReset()
    respondToSession.mockImplementation(async () => Response.json(null))
    respondToSignOut.mockReset()
    respondToSignOut.mockImplementation(async () => Response.json({ success: true }))
    onSignedOut.mockReset()
    onError.mockReset()
})

afterEach(() => onlineManager.setOnline(true))

describe('로그아웃 성공', () => {
    test('넘긴 조회와 세션을 지운 뒤에 알리고 공개 조회는 남긴다', async () => {
        const queryClient = createSignedInClient()
        const { result } = renderSignOut(queryClient)
        expect(result.current.viewer.status).toBe('admin')
        onSignedOut.mockImplementation(() => {
            expect(queryClient.getQueriesData({ queryKey: QUERY_KEY.VIEWER.ALL })).toEqual([])
            expect(queryClient.getQueryData(sessionQueryOptions().queryKey)).toBeNull()
        })

        act(() => result.current.signOut())
        await waitFor(() => expect(result.current.viewer).toEqual({ status: 'guest', user: null }))

        expect(onSignedOut).toHaveBeenCalledTimes(1)
        expect(onError).not.toHaveBeenCalled()
        expect(queryClient.getQueryData<string[]>(PUBLIC_KEY)).toEqual(['post'])
    })

    test('세션을 다시 읽지 못해도 이전 사용자가 남지 않는다', async () => {
        respondToSession.mockRejectedValue(new TypeError('Failed to fetch'))
        const { result } = renderSignOut(createSignedInClient())

        act(() => result.current.signOut())

        await waitFor(() => expect(onSignedOut).toHaveBeenCalledTimes(1))
        await waitFor(() => expect(result.current.viewer.status).toBe('guest'))
    })

    test('먼저 보낸 세션 요청이 늦게 답해도 이전 사용자가 돌아오지 않는다', async () => {
        const session = Promise.withResolvers<Response>()
        respondToSession.mockReturnValue(session.promise)
        const queryClient = createSignedInClient()
        const { result } = renderSignOut(queryClient)
        act(() => void queryClient.invalidateQueries({ queryKey: QUERY_KEY.AUTH.SESSION }))
        await waitFor(() => expect(respondToSession).toHaveBeenCalledTimes(1))

        act(() => result.current.signOut())
        await waitFor(() => expect(result.current.viewer.status).toBe('guest'))
        await act(async () => session.resolve(Response.json({ user: USER })))
        await waitFor(() => expect(queryClient.isFetching()).toBe(0))

        expect(queryClient.getQueryData(sessionQueryOptions().queryKey)).toBeNull()
    })

    test('로그아웃하는 동안 받던 공개 조회를 끊지 않는다', async () => {
        const posts = Promise.withResolvers<string[]>()
        const queryClient = createSignedInClient()
        const { result } = renderSignOut(queryClient)
        const running = queryClient.fetchQuery({ queryKey: PUBLIC_KEY, queryFn: () => posts.promise })

        act(() => result.current.signOut())
        await waitFor(() => expect(onSignedOut).toHaveBeenCalledTimes(1))
        posts.resolve(['new post'])

        expect(await running).toEqual(['new post'])
    })

    test('요청하는 동안 대기 상태이고 버튼이 사라져도 끝까지 처리한다', async () => {
        const request = Promise.withResolvers<Response>()
        respondToSignOut.mockReturnValue(request.promise)
        const { result, unmount } = renderSignOut(createSignedInClient())

        act(() => result.current.signOut())
        await waitFor(() => expect(result.current.isPending).toBe(true))
        unmount()
        request.resolve(Response.json({ success: true }))

        await waitFor(() => expect(onSignedOut).toHaveBeenCalledTimes(1))
    })

    test('지울 조회가 없어도 된다', async () => {
        const queryClient = createSignedInClient()
        const { result } = renderHook(() => useSignOut({ client: createTestAuthClient(respond), viewerQueryKeys: [], onSignedOut, onError }), {
            wrapper: createQueryWrapper(queryClient),
        })

        act(() => result.current.signOut())

        await waitFor(() => expect(onSignedOut).toHaveBeenCalledTimes(1))
        expect(queryClient.getQueryData<string[]>(QUERY_KEY.VIEWER.IMAGES)).toEqual(['image'])
    })
})

describe('로그아웃 실패', () => {
    const expectUntouched = async (queryClient: QueryClient) => {
        await waitFor(() => expect(onError).toHaveBeenCalledTimes(1))
        expect(onError).toHaveBeenCalledWith()
        expect(onSignedOut).not.toHaveBeenCalled()
        expect(queryClient.getQueryData(sessionQueryOptions().queryKey)).toEqual({ user: USER, permissions: {} })
        expect(queryClient.getQueryData<string[]>(QUERY_KEY.VIEWER.IMAGES)).toEqual(['image'])
    }

    test('서버가 거절하면 조회를 지우지 않고 알린다', async () => {
        respondToSignOut.mockImplementation(async () => Response.json({ code: 'INVALID_ORIGIN', message: 'Invalid origin' }, { status: 403 }))
        const queryClient = createSignedInClient()
        const { result } = renderSignOut(queryClient)

        act(() => result.current.signOut())

        await expectUntouched(queryClient)
        await waitFor(() => expect(result.current.isPending).toBe(false))
        expect(result.current.viewer.status).toBe('admin')
    })

    test('연결이 끊기면 조회를 지우지 않고 알린다', async () => {
        respondToSignOut.mockRejectedValue(new TypeError('Failed to fetch'))
        const queryClient = createSignedInClient()
        const { result } = renderSignOut(queryClient)

        act(() => result.current.signOut())

        await expectUntouched(queryClient)
    })

    test('오프라인이면 다시 연결될 때까지 멈춰 있지 않고 바로 알린다', async () => {
        onlineManager.setOnline(false)
        respondToSignOut.mockRejectedValue(new TypeError('Failed to fetch'))
        const queryClient = createSignedInClient()
        const { result } = renderSignOut(queryClient)

        act(() => result.current.signOut())

        await expectUntouched(queryClient)
    })
})

describe('저장하지 않은 입력이 있는 화면', () => {
    const LABELS = { title: '저장하지 않은 변경', description: '이 화면을 떠나면 사라집니다.', confirm: '나가기', cancel: '계속 편집' }
    const isUnloadAsked = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

    test('먼저 묻고, 나가기로 하면 끝날 때까지 브라우저가 다시 묻지 않는다', async () => {
        const answer = Promise.withResolvers<Response>()
        respondToSignOut.mockImplementation(() => answer.promise)
        const { result } = renderSignOut(createSignedInClient())
        render(<UnsavedChangesGuard isDirty labels={LABELS} />)

        act(() => result.current.signOut())
        expect(respondToSignOut).not.toHaveBeenCalled()
        expect(isUnloadAsked()).toBe(true)

        await act(async () => fireEvent.click(screen.getByRole('button', { name: LABELS.confirm })))
        expect(respondToSignOut).toHaveBeenCalledTimes(1)
        expect(isUnloadAsked()).toBe(false)

        onSignedOut.mockImplementation(() => expect(isUnloadAsked()).toBe(false))
        await act(async () => answer.resolve(Response.json({ success: true })))
        await waitFor(() => expect(onSignedOut).toHaveBeenCalledTimes(1))
    })

    test('머물기로 하면 로그아웃하지 않는다', async () => {
        const { result } = renderSignOut(createSignedInClient())
        render(<UnsavedChangesGuard isDirty labels={LABELS} />)

        act(() => result.current.signOut())
        await act(async () => fireEvent.click(screen.getByRole('button', { name: LABELS.cancel })))

        expect(respondToSignOut).not.toHaveBeenCalled()
        expect(isUnloadAsked()).toBe(true)
    })
})
