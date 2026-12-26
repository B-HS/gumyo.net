import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useSetAccountPassword } = await import('@entities/rbms/account/account.query')
const { useIssueApiToken } = await import('@entities/rbms/token/token.query')

const SESSION = { user: { id: 'user-1', name: '홍', email: null, image: null, role: 'user', loginId: 'hong' } }

afterEach(() => {
    mock.restore()
})

test('바꾼 비밀번호는 요청을 비우면 캐시에 남지 않는다', async () => {
    stubHub(({ method }) => (method === 'GET' ? Response.json(SESSION) : new Response(null, { status: 204 })))
    const queryClient = new QueryClient()
    const { result } = renderHook(() => useSetAccountPassword({ userId: SESSION.user.id, mark: 'mark' }), {
        wrapper: createQueryWrapper(queryClient),
    })
    await act(() => result.current.mutateAsync({ password: '새비밀번호여덟자' }))
    act(() => result.current.reset())

    await waitFor(() => expect(queryClient.getMutationCache().getAll()).toHaveLength(0))
})

test('발급한 토큰은 요청을 비우면 캐시에 남지 않는다', async () => {
    stubHub(() => createDataResponse({ id: 'token-1', token: 'secret', label: '집', created_at: 1 }))
    const queryClient = new QueryClient()
    const { result } = renderHook(useIssueApiToken, { wrapper: createQueryWrapper(queryClient) })
    await act(() => result.current.mutateAsync('집'))
    act(() => result.current.reset())

    await waitFor(() => expect(queryClient.getMutationCache().getAll()).toHaveLength(0))
})
