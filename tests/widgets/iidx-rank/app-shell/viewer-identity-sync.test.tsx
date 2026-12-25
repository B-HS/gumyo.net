import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { FC, PropsWithChildren } from 'react'
import { ApiError } from '@shared/api/api-error'
import { VIEWER_CHANGED_ERROR_CODE } from '@shared/iidx-rank/constants/viewer'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import { IdentityTransitionProvider } from '@shared/iidx-rank/providers/identity-transition-provider'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

type ServerUserId = string | null | undefined

const FIRST_USER_ID = 'user-1'
const SECOND_USER_ID = 'user-2'
const refresh = mock()
const respond = mock<() => Promise<Response>>()
const router = { refresh }

let authClient = createTestAuthClient(() => respond())
let serverUserId: ServerUserId

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { useSession: () => authClient.useSession() } }))

const { ViewerIdentitySync } = await import('@widgets/iidx-rank/app-shell/viewer-identity-sync')

const useSubject = () => ({ transition: useIdentityTransition(), refetch: authClient.useSession().refetch })

const answerWith = (userId: string | null) => async () => Response.json(userId && { session: { id: 'session-1' }, user: { id: userId } })
const fail = async () => Response.json({ code: 'FAILED_TO_GET_SESSION' }, { status: 500 })

const setUp = async (initialUserId: ServerUserId, firstRespond = answerWith(FIRST_USER_ID)) => {
    serverUserId = initialUserId
    respond.mockImplementation(firstRespond)
    authClient = createTestAuthClient(() => respond())

    const queryClient = new QueryClient()
    queryClient.setQueryData(IIDX_QUERY_KEY.CATALOG.LIST, 'catalog')
    queryClient.setQueryData(IIDX_QUERY_KEY.CHECKER.RECORDS(FIRST_USER_ID), 'records')
    queryClient.setQueryData(IIDX_QUERY_KEY.PROFILE.ME, 'profile')

    const Wrapper: FC<PropsWithChildren> = ({ children }) => (
        <QueryClientProvider client={queryClient}>
            <IdentityTransitionProvider>
                {children}
                <ViewerIdentitySync initialUserId={serverUserId} />
            </IdentityTransitionProvider>
        </QueryClientProvider>
    )
    const { result, rerender } = renderHook(useSubject, { wrapper: Wrapper })
    await waitFor(() => expect(respond).toHaveBeenCalledTimes(1))
    await act(async () => {})

    return {
        result,
        readSessionAgain: (nextRespond: () => Promise<Response>) => {
            respond.mockImplementation(nextRespond)
            return act(() => result.current.refetch())
        },
        queryClient,
        readKeys: () =>
            queryClient
                .getQueryCache()
                .getAll()
                .map(({ queryKey }) => queryKey[0]),
        answerFromServer: (userId: ServerUserId) => {
            serverUserId = userId
            return act(async () => rerender())
        },
    }
}

beforeEach(() => {
    refresh.mockReset()
    respond.mockReset()
})

test('계정이 바뀌면 곡 목록만 남기고 화면을 다시 읽는다', async () => {
    const { queryClient, readKeys, readSessionAgain } = await setUp(FIRST_USER_ID)
    queryClient.getMutationCache().build(queryClient, {})
    expect(refresh).not.toHaveBeenCalled()

    await readSessionAgain(answerWith(SECOND_USER_ID))

    expect(readKeys()).toEqual(['catalog'])
    expect(queryClient.getMutationCache().getAll()).toEqual([])
    expect(refresh).toHaveBeenCalledTimes(1)
})

test('로그아웃하면 서버의 화면까지 비로그인이 된 뒤에 전환을 끝낸다', async () => {
    const { result, readSessionAgain, answerFromServer } = await setUp(FIRST_USER_ID)
    act(() => result.current.transition.begin(FIRST_USER_ID))
    await readSessionAgain(answerWith(null))
    expect(result.current.transition.isPending).toBe(true)

    await answerFromServer(null)
    expect(result.current.transition.isPending).toBe(false)
})

test.each([
    ['처음', fail],
    ['다시 읽을 때', answerWith(FIRST_USER_ID)],
])('세션을 %s 읽지 못해도 받은 것을 지우지 않는다', async (_name, firstRespond) => {
    const { readKeys, readSessionAgain } = await setUp(FIRST_USER_ID, firstRespond)
    await readSessionAgain(fail)

    expect(readKeys()).toEqual(['catalog', 'checker', 'profile'])
    expect(refresh).not.toHaveBeenCalled()
})

test.each([
    ['비로그인이라고 답하면', FIRST_USER_ID, null],
    ['세션을 읽지 못하면', FIRST_USER_ID, undefined],
    ['처음부터 세션을 읽지 못했으면', undefined, undefined],
])('로그아웃 뒤의 조회가 실패하고 서버가 %s 비로그인으로 끝낸다', async (_name, before, after) => {
    const { result, readKeys, readSessionAgain, answerFromServer } = await setUp(before)
    refresh.mockClear()
    act(() => result.current.transition.begin(FIRST_USER_ID))
    await readSessionAgain(fail)
    await answerFromServer(after)

    expect(refresh).toHaveBeenCalledTimes(1)
    expect(result.current.transition.isPending).toBe(false)
    expect(readKeys()).toEqual(['catalog'])
})

test.each([
    [VIEWER_CHANGED_ERROR_CODE, 2],
    ['INVALID_INPUT', 1],
])('저장이 %s 로 실패하면 세션 조회는 모두 %d번이다', async (code, expectedCount) => {
    const { queryClient } = await setUp(FIRST_USER_ID)
    const mutation = queryClient.getMutationCache().build(queryClient, {
        mutationFn: () => Promise.reject(new ApiError(code, 'failed', { status: 409 })),
    })
    await act(() => mutation.execute(undefined).catch(() => undefined))

    expect(respond).toHaveBeenCalledTimes(expectedCount)
})
