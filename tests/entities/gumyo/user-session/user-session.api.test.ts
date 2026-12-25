import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const respondToAuth = mock<(path: string, body: unknown) => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient((path, body) => respondToAuth(path, body)) }))

const { endSession, getUserSessionList } = await import('@entities/gumyo/user-session/user-session.api')
const { useEndSession, useEndUserSessions } = await import('@entities/gumyo/user-session/user-session.query')
const { userSessionListQuerySchema } = await import('@entities/gumyo/user-session/user-session.schema')

const { showError } = setUpFakeToast()

const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const SESSION = {
    id: 'session-1',
    userId: 'user-1',
    userEmail: 'member@example.com',
    ipAddress: null,
    userAgent: null,
    impersonatedBy: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    expiresAt: TIMESTAMP,
    isCurrent: true,
}
const PAGINATION = { page: 1, limit: 20, total: 1, totalPages: 1 }
const STORED_KEYS = [CONSOLE_QUERY_KEY.USER_SESSIONS.LIST({ page: 1 }), CONSOLE_QUERY_KEY.USERS.DETAIL('user-1')]

const createStoredClient = () => {
    const queryClient = new QueryClient()
    STORED_KEYS.forEach((queryKey) => queryClient.setQueryData(queryKey, 'stored'))
    return queryClient
}

const readStale = (queryClient: QueryClient) => STORED_KEYS.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)

beforeEach(() => {
    respondToAuth.mockReset()
    respondToAuth.mockImplementation(async () => Response.json({ success: true }))
})

afterEach(() => mock.restore())

test('조건을 보내고 토큰이 섞여 와도 남기지 않는다', async () => {
    const calls = stubHub(() => Response.json({ success: true, data: [{ ...SESSION, token: 'secret' }], pagination: PAGINATION }))
    const query = userSessionListQuerySchema.parse({ userId: 'user-1', state: 'all', sort: 'expiresAt', order: 'asc' })

    expect(await getUserSessionList(query)).toEqual({ data: [SESSION], pagination: PAGINATION })
    expect(calls[0]?.path).toBe('/api/admin/sessions?userId=user-1&state=all&sort=expiresAt&order=asc&page=1')
})

test('세션 하나를 끊고 세션과 사용자를 다시 읽는다', async () => {
    const calls = stubHub(() => createDataResponse({ id: 'session-1', userId: 'user-1' }))
    const queryClient = createStoredClient()
    const { result } = renderHook(() => useEndSession(), { wrapper: createQueryWrapper(queryClient) })

    await act(async () => result.current.mutateAsync('session-1'))

    expect(calls).toMatchObject([{ method: 'DELETE', path: '/api/admin/sessions/session-1' }])
    expect(readStale(queryClient)).toEqual([true, true])
})

test('경로를 바꾸는 번호로는 끊지 않는다', async () => {
    const calls = stubHub(() => createDataResponse({ id: '..', userId: 'user-1' }))

    await expect(endSession('..')).rejects.toThrow()
    expect(calls).toEqual([])
})

test('이미 끊긴 세션이면 알리고 목록을 다시 읽는다', async () => {
    stubHub(() => createErrorResponse(404, 'NOT_FOUND', 'not found'))
    const queryClient = createStoredClient()
    const { result } = renderHook(() => useEndSession(), { wrapper: createQueryWrapper(queryClient) })

    act(() => result.current.mutate('session-1'))
    await waitFor(() => expect(showError).toHaveBeenCalledWith('이미 없는 항목입니다.'))

    expect(readStale(queryClient)).toEqual([true, true])
})

test('한 사용자의 세션을 모두 끊는다', async () => {
    const queryClient = createStoredClient()
    const { result } = renderHook(() => useEndUserSessions(), { wrapper: createQueryWrapper(queryClient) })

    await act(async () => result.current.mutateAsync('user-1'))

    expect(respondToAuth.mock.calls).toEqual([['/api/auth/admin/revoke-user-sessions', { userId: 'user-1' }]])
    expect(readStale(queryClient)).toEqual([true, true])
})
