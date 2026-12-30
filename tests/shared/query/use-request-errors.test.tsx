import { expect, mock, test } from 'bun:test'
import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { FC, PropsWithChildren } from 'react'
import { ApiError, isSessionEnded } from '@shared/api/api-error'
import { useRequestErrors } from '@shared/query/use-request-errors'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'

test('실패한 조회와 변경을 모두 알리고, 화면을 떠나면 멈춘다', async () => {
    const queryClient = createTestQueryClient()
    const Wrapper: FC<PropsWithChildren> = ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    const onError = mock()
    const refuse = async () => {
        throw new ApiError('UNAUTHORIZED')
    }
    const failQuery = (name: string) => queryClient.fetchQuery({ queryKey: [name], queryFn: refuse }).catch(() => null)

    const { unmount } = renderHook(() => useRequestErrors(onError), { wrapper: Wrapper })
    await failQuery('first')
    const mutation = queryClient.getMutationCache().build(queryClient, { mutationFn: refuse })
    await mutation.execute(undefined).catch(() => null)

    expect(onError.mock.calls.map(([error, failed]) => [isSessionEnded(error), failed === mutation])).toEqual([
        [true, false],
        [true, true],
    ])

    unmount()
    await failQuery('second')
    expect(onError).toHaveBeenCalledTimes(2)
})

test('AI 키가 거절된 401 은 로그인이 끝난 것으로 보지 않는다', () => {
    expect(isSessionEnded(new ApiError('AI_CREDENTIALS_INVALID', undefined, { status: 401 }))).toBe(false)
})
