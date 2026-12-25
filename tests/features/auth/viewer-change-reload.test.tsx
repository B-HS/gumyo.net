import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, render, waitFor } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json(null)) }))

const { ViewerChangeReload } = await import('@features/auth/viewer-change-reload')

const USER = { id: 'u1', name: '사용자', email: 'user@example.com' }
const originalReload = window.location.reload
const reload = mock()

beforeEach(() => {
    reload.mockClear()
    window.location.reload = reload
})

afterEach(() => {
    window.location.reload = originalReload
})

test('같은 사용자이거나 로그아웃하면 그대로 두고, 다른 사용자가 되면 문서를 새로 읽는다', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const setSession = (session: object | null) => act(async () => void queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, session))
    queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, { user: USER, permissions: {} })
    render(<ViewerChangeReload userId={USER.id} />, { wrapper: createQueryWrapper(queryClient) })

    await setSession(null)
    expect(reload).not.toHaveBeenCalled()

    await setSession({ user: { ...USER, id: 'u2' }, permissions: {} })
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
})
