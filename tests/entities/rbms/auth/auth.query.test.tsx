import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { showError } = setUpFakeToast()
const { useIsSameViewer, useSessionUser, useSignIn, useSignOut } = await import('@entities/rbms/auth/auth.query')

const USER = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const PLAYER = { id: 'user-1', login_id: 'hong', name: '홍길동', role: 'user' }
const respond = mock<(url: string, init?: RequestInit) => Response>()
const originalFetch = globalThis.fetch

let queryClient: QueryClient

const render = <Result,>(callback: () => Result) => renderHook(callback, { wrapper: createQueryWrapper(queryClient) }).result

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    respond.mockReset()
    globalThis.fetch = Object.assign(async (url: RequestInfo | URL, init?: RequestInit) => respond(String(url), init), originalFetch)
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

const fillCache = () => {
    queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.LIST, [])
    queryClient.setQueryData(RBMS_QUERY_KEY.STATS.SUMMARY, { charts: 0, players: 0, scores: 0 })
}
const readCache = () => [RBMS_QUERY_KEY.FOLDER.LIST, RBMS_QUERY_KEY.STATS.SUMMARY].map((key) => queryClient.getQueryData(key) !== undefined)

describe('보고 있는 사람', () => {
    test('첫 답이 올 때까지 기다린다', async () => {
        respond.mockImplementation(() => Response.json({ user: USER }))
        const result = render(useSessionUser)

        expect(result.current).toEqual({ user: null, isPending: true })
        await waitFor(() => expect(result.current).toEqual({ user: USER, isPending: false }))
        expect(respond.mock.calls[0]?.[0]).toBe('/api/auth/get-session')
    })

    test('세션이 없거나 읽지 못하면 비로그인이다', async () => {
        respond.mockImplementation(() => Response.json(null))
        const result = render(useSessionUser)
        await waitFor(() => expect(result.current).toEqual({ user: null, isPending: false }))

        queryClient.clear()
        respond.mockImplementation(() => Response.json({}, { status: 503 }))
        const failed = render(useSessionUser)
        await waitFor(() => expect(failed.current).toEqual({ user: null, isPending: false }))
    })

    test('서버가 그린 사람과 달라지면 알린다', async () => {
        respond.mockImplementation(() => Response.json({ user: USER }))
        const result = render(() => useIsSameViewer(USER.id))

        expect(result.current).toBe(true)
        await waitFor(() => expect(queryClient.getQueryData(RBMS_QUERY_KEY.AUTH.SESSION)).toEqual({ user: USER }))
        expect(result.current).toBe(true)

        act(() => {
            queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, null)
        })
        await waitFor(() => expect(result.current).toBe(false))
    })

    test('세션을 한 번도 읽지 못했으면 서버가 그린 사람으로 두고, 답을 받은 뒤에 견준다', async () => {
        respond.mockImplementation(() => Response.json({}, { status: 503 }))
        const result = render(() => ({ isSame: useIsSameViewer(USER.id), session: useSessionUser() }))
        await waitFor(() => expect(result.current.session).toEqual({ user: null, isPending: false }))
        expect(result.current.isSame).toBe(true)

        respond.mockImplementation(() => Response.json(null))
        await act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))
        await waitFor(() => expect(result.current.isSame).toBe(false))
    })

    test('게임 계정을 넘기면 그 계정이 바뀐 것도 알린다', async () => {
        queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, { user: USER })
        respond.mockImplementation(() => Response.json({ user: USER }))
        const byAccount = render(() => useIsSameViewer(USER.id, USER.loginId))
        const byUser = render(() => useIsSameViewer(USER.id))
        expect([byAccount.current, byUser.current]).toEqual([true, true])

        act(() => {
            queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, { user: { ...USER, loginId: null } })
        })

        await waitFor(() => expect([byAccount.current, byUser.current]).toEqual([false, true]))
    })

    test.each([
        ['다른 사람으로 바뀌면 앞사람의 자료만 지운다', { user: { ...USER, id: 'user-2' } }, [false, true]],
        ['세션이 끝나면 앞사람의 자료만 지운다', null, [false, true]],
        ['게임 계정이 바뀌면 앞 계정의 자료만 지운다', { user: { ...USER, loginId: 'kim' } }, [false, true]],
        ['게임 계정을 끊으면 앞 계정의 자료만 지운다', { user: { ...USER, loginId: null } }, [false, true]],
        ['같은 사람이면 자료를 지우지 않는다', { user: USER }, [true, true]],
    ])('다른 탭에서 %s', async (_name, nextSession, expected) => {
        respond.mockImplementation(() => Response.json({ user: USER }))
        const result = render(useSessionUser)
        await waitFor(() => expect(result.current.user).toEqual(USER))
        fillCache()

        respond.mockImplementation(() => Response.json(nextSession))
        await act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))

        await waitFor(() => expect(result.current.user).toEqual(nextSession?.user ?? null))
        expect(readCache()).toEqual(expected)
    })

    test('게임 계정이 바뀌면 이어진 계정의 정보는 지우지 않고 다시 읽게 한다', async () => {
        queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, { user: USER })
        queryClient.setQueryData(RBMS_QUERY_KEY.ACCOUNT.ALL, {})
        respond.mockImplementation(() => Response.json({ user: { ...USER, loginId: null } }))
        render(useSessionUser)
        await act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))

        expect(queryClient.getQueryState(RBMS_QUERY_KEY.ACCOUNT.ALL)).toMatchObject({ data: {}, isInvalidated: true })
    })

    test('세션을 다시 읽지 못하면 자료를 지우지 않는다', async () => {
        queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, { user: USER })
        fillCache()
        respond.mockImplementation(() => Response.json({}, { status: 500 }))
        const result = render(useSessionUser)
        await act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))

        expect(result.current.user).toEqual(USER)
        expect(readCache()).toEqual([true, true])
    })
})

describe('로그인과 로그아웃', () => {
    test('로그인하면 앞사람의 자료만 지운다', async () => {
        fillCache()
        respond.mockImplementation(() => Response.json({ success: true, data: { user: PLAYER } }))
        const result = render(useSignIn)
        await act(() => result.current.mutateAsync({ id: 'hong', password: '비밀번호' }))

        expect(respond.mock.calls[0]?.[0]).toBe('/api/fe/auth/login')
        expect(readCache()).toEqual([false, true])
    })

    test('틀린 비밀번호는 자료를 지우지 않고 알림 없이 오류를 돌려준다', async () => {
        fillCache()
        respond.mockImplementation(() => Response.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'x' } }, { status: 401 }))
        const result = render(useSignIn)
        const failure = await act(() => result.current.mutateAsync({ id: 'hong', password: 'x' }).catch((error: unknown) => error))

        expect(failure).toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
        expect(readCache()).toEqual([true, true])
        expect(showError).not.toHaveBeenCalled()
    })

    test('로그아웃하면 세션과 자료를 지우고 알린다', async () => {
        fillCache()
        queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, { user: USER })
        respond.mockImplementation(() => Response.json({ success: true }))
        const onSignedOut = mock()
        const result = render(() => useSignOut(onSignedOut))
        await act(() => result.current.mutateAsync())

        expect([respond.mock.calls[0]?.[0], respond.mock.calls[0]?.[1]?.method]).toEqual(['/api/auth/sign-out', 'POST'])
        expect(queryClient.getQueryData(RBMS_QUERY_KEY.AUTH.SESSION)).toBeNull()
        expect(readCache()).toEqual([false, true])
        expect(onSignedOut).toHaveBeenCalledTimes(1)
    })

    test('로그아웃하지 못하면 그대로 두고 알린다', async () => {
        fillCache()
        respond.mockImplementation(() => Response.json({}, { status: 500 }))
        const onSignedOut = mock()
        const result = render(() => useSignOut(onSignedOut))
        await act(() => result.current.mutateAsync().catch(() => undefined))

        expect(readCache()).toEqual([true, true])
        expect(onSignedOut).not.toHaveBeenCalled()
        expect(showError).toHaveBeenCalledWith(ko.pages.auth.signOutFailed)
    })
})
