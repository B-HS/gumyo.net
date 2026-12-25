import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { notifyManager, onlineManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { useToastMutation } = await import('@shared/hooks/use-toast-mutation')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const LIST_KEY = ['posts']
const DETAIL_KEY = ['post', 1]

const renderMutation = <Input, Output>(options: Parameters<typeof useToastMutation<Input, Output>>[0], queryClient = new QueryClient()) =>
    renderHook(() => useToastMutation(options), { wrapper: createQueryWrapper(queryClient) }).result

afterEach(() => onlineManager.setOnline(true))

describe('useToastMutation', () => {
    test('요청, 다시 받기, onSuccess, 성공 알림 순서로 앞의 것이 모두 끝난 뒤에 이어 간다', async () => {
        const [request, listRefetch, detailRefetch, followUp] = Array.from({ length: 4 }, () => Promise.withResolvers<void>())
        const queryClient = new QueryClient()
        const refetch = spyOn(queryClient, 'invalidateQueries').mockReturnValueOnce(listRefetch.promise).mockReturnValueOnce(detailRefetch.promise)
        const onSuccess = mock(() => followUp.promise)
        const result = renderMutation(
            { mutationFn: () => request.promise, successMessage: '저장했습니다', invalidate: [LIST_KEY, DETAIL_KEY], onSuccess },
            queryClient,
        )
        const countCalls = () => [refetch.mock.calls.length, onSuccess.mock.calls.length, showSuccess.mock.calls.length]

        await act(async () => result.current.mutate(undefined))
        expect(countCalls()).toEqual([0, 0, 0])

        await act(async () => request.resolve())
        expect(countCalls()).toEqual([2, 0, 0])

        await act(async () => listRefetch.resolve())
        expect(countCalls()).toEqual([2, 0, 0])

        await act(async () => detailRefetch.resolve())
        expect(countCalls()).toEqual([2, 1, 0])

        await act(async () => followUp.resolve())
        expect(countCalls()).toEqual([2, 1, 1])
        expect(showSuccess.mock.calls).toEqual([['저장했습니다']])
    })

    test('입력만 요청에 넘기고 결과와 입력을 onSuccess 와 문구에 넘긴다', async () => {
        const mutationFn = mock(async (isFollowing: boolean) => ({ isFollowing }))
        const onSuccess = mock()
        const result = renderMutation({
            mutationFn,
            successMessage: ({ isFollowing }) => (isFollowing ? '팔로우했습니다' : '팔로우를 취소했습니다'),
            onSuccess,
        })

        await act(() => result.current.mutateAsync(false))

        expect(mutationFn.mock.calls).toEqual([[false]])
        expect(onSuccess.mock.calls).toEqual([[{ isFollowing: false }, false]])
        expect(showSuccess.mock.calls).toEqual([['팔로우를 취소했습니다']])
    })

    test.each([
        { refetchType: undefined, requestCount: 2 },
        { refetchType: 'none', requestCount: 1 },
    ] as const)('보고 있는 조회를 다시 받을지 고른다: %p', async ({ refetchType, requestCount }) => {
        const queryFn = mock(async () => 'data')
        const { result } = renderHook(
            () => ({
                query: useQuery({ queryKey: LIST_KEY, queryFn }),
                mutation: useToastMutation({ mutationFn: async () => null, successMessage: '삭제했습니다', invalidate: [LIST_KEY], refetchType }),
            }),
            { wrapper: createQueryWrapper(new QueryClient()) },
        )
        await waitFor(() => expect(result.current.query.isSuccess).toBe(true))

        await act(() => result.current.mutation.mutateAsync())

        expect(queryFn).toHaveBeenCalledTimes(requestCount)
        expect(result.current.query.isStale).toBe(true)
    })

    test('넘기지 않은 조회는 다시 받지 않는다', async () => {
        const queryClient = new QueryClient()
        ;[LIST_KEY, DETAIL_KEY].forEach((queryKey) => queryClient.setQueryData(queryKey, 'data'))
        const result = renderMutation({ mutationFn: async () => null, successMessage: '저장했습니다', invalidate: [LIST_KEY] }, queryClient)

        await act(() => result.current.mutateAsync(undefined))

        expect([LIST_KEY, DETAIL_KEY].map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual([true, false])
    })

    test('실패하면 오류로 만든 문구만 알린다', async () => {
        const onSuccess = mock()
        const result = renderMutation({
            mutationFn: () => Promise.reject(new Error('FORBIDDEN')),
            successMessage: '저장했습니다',
            toErrorMessage: ({ message }) => `실패: ${message}`,
            onSuccess,
        })

        await act(async () => result.current.mutate(undefined))
        await waitFor(() => expect(result.current.isError).toBe(true))

        expect(showError.mock.calls).toEqual([['실패: FORBIDDEN']])
        expect(onSuccess).not.toHaveBeenCalled()
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('오프라인이면 다시 연결될 때까지 기다리지 않고 바로 알린다', async () => {
        onlineManager.setOnline(false)
        const result = renderMutation({
            mutationFn: () => Promise.reject(new Error('NETWORK')),
            successMessage: '저장했습니다',
            toErrorMessage: ({ message }) => message,
        })

        await act(async () => result.current.mutate(undefined))
        await waitFor(() => expect(result.current.isError).toBe(true))

        expect(showError.mock.calls).toEqual([['NETWORK']])
    })

    test('오류 문구를 넘기지 않으면 알리지 않고 오류만 돌려준다', async () => {
        const result = renderMutation({ mutationFn: () => Promise.reject(new Error('INVALID')), successMessage: '저장했습니다' })

        await act(async () => result.current.mutate(undefined))
        await waitFor(() => expect(result.current.error?.message).toBe('INVALID'))

        expect(showError).not.toHaveBeenCalled()
    })

    test('scope 가 같으면 차례대로 실행한다', async () => {
        const requests: PromiseWithResolvers<void>[] = []
        const mutationFn = mock(() => {
            const request = Promise.withResolvers<void>()
            requests.push(request)
            return request.promise
        })
        const result = renderMutation({ mutationFn, successMessage: '저장했습니다', scope: { id: 'profile-save' } })

        await act(async () => {
            result.current.mutate(undefined)
            result.current.mutate(undefined)
        })
        expect(mutationFn).toHaveBeenCalledTimes(1)

        await act(async () => requests[0]?.resolve())
        await waitFor(() => expect(mutationFn).toHaveBeenCalledTimes(2))
        await act(async () => requests[1]?.resolve())
        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect(showSuccess).toHaveBeenCalledTimes(2)
    })

    test('성공 문구를 넘기지 않으면 알리지 않고 onSuccess 만 부른다', async () => {
        const onSuccess = mock()
        const result = renderMutation({ mutationFn: async () => null, onSuccess })

        await act(() => result.current.mutateAsync(undefined))

        expect(onSuccess).toHaveBeenCalledTimes(1)
        expect(showSuccess).not.toHaveBeenCalled()
    })
})
