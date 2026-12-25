import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { HubRequest } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const respondToAuth = mock<(path: string, body: unknown) => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient((path, body) => respondToAuth(path, body)) }))

const { banUser, getUserDetail, getUserList, setUserRoles, unbanUser, updateUserQuota } = await import('@entities/gumyo/user/user.api')
const { useBanUser, userDetailQueryOptions, userListQueryOptions, useSetUserRoles, useUnbanUser, useUpdateUserQuota } =
    await import('@entities/gumyo/user/user.query')
const { getBanReasonText, userListQuerySchema } = await import('@entities/gumyo/user/user.schema')

const { showSuccess, showError } = setUpFakeToast()

const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const USER = {
    id: 'user-1',
    email: 'member@example.com',
    name: '홍길동',
    image: null,
    roles: ['editor', 'operator'],
    banned: false,
    banReason: null,
    banExpires: null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 1024,
    storageUsedBytes: 0,
    lastSessionAt: null,
    createdAt: TIMESTAMP,
}
const RECORD = { ...USER, emailVerified: true, updatedAt: TIMESTAMP }
const DETAIL = {
    user: RECORD,
    accounts: [{ id: 'account-1', providerId: 'google', accountId: '1', createdAt: TIMESTAMP }],
    usage: { storageUsedBytes: 0, mailAccounts: 1, events: 2, assets: 3, comments: 4 },
}
const PAGINATION = { page: 2, limit: 20, total: 21, totalPages: 2 }

const createAuthError = (status: number, body: object) => Response.json(body, { status })

const createStoredClient = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(CONSOLE_QUERY_KEY.USERS.LIST({ page: 1 }), 'users')
    queryClient.setQueryData(CONSOLE_QUERY_KEY.USER_SESSIONS.LIST({ page: 1 }), 'sessions')
    return queryClient
}

const readStale = (queryClient: QueryClient) => ({
    users: queryClient.getQueryState(CONSOLE_QUERY_KEY.USERS.LIST({ page: 1 }))?.isInvalidated,
    sessions: queryClient.getQueryState(CONSOLE_QUERY_KEY.USER_SESSIONS.LIST({ page: 1 }))?.isInvalidated,
})

beforeEach(() => {
    respondToAuth.mockReset()
    respondToAuth.mockImplementation(async () => Response.json({ user: { id: USER.id } }))
})

afterEach(() => mock.restore())

describe('사용자 읽기', () => {
    test('목록의 조건을 보내고 쪽 목록을 받는다', async () => {
        const calls = stubHub(() => Response.json({ success: true, data: [USER], pagination: PAGINATION }))
        const query = userListQuerySchema.parse({ q: ' kim ', role: 'admin', banned: 'false', sort: 'password', page: '2' })

        expect(await getUserList(query)).toEqual({ data: [USER], pagination: PAGINATION })
        expect(calls[0]).toMatchObject({ method: 'GET', path: '/api/admin/users?q=kim&role=admin&banned=false&page=2' })
    })

    test('상세를 받고 응답에 토큰이 섞여 와도 남기지 않는다', async () => {
        stubHub(() => createDataResponse({ ...DETAIL, accounts: [{ ...DETAIL.accounts[0], accessToken: 'secret' }] }))

        expect(await getUserDetail('user-1')).toEqual(DETAIL)
    })

    test('경로를 바꾸는 번호는 요청하지 않고 없는 사용자로 본다', async () => {
        const calls = stubHub(() => createDataResponse(DETAIL))

        expect(getUserDetail('..')).rejects.toMatchObject({ code: 'NOT_FOUND', status: 404 })
        expect(calls).toEqual([])
    })

    test('서버가 넘긴 요청 함수로 같은 키의 자료를 읽는다', async () => {
        const paths: string[] = []
        const request: HubRequest = async (path, schema) => {
            paths.push(path)
            const isList = path === '/api/admin/users'
            return schema.parse({ success: true, data: isList ? [USER] : DETAIL, pagination: PAGINATION })
        }
        const queryClient = new QueryClient()
        await queryClient.fetchQuery(userDetailQueryOptions('user-1', request))
        await queryClient.fetchQuery(userListQueryOptions({ page: 1 }, request))

        expect(paths).toEqual(['/api/admin/users/user-1', '/api/admin/users'])
        expect(queryClient.getQueryData(userDetailQueryOptions('user-1').queryKey)).toEqual(DETAIL)
    })
})

describe('사용자 바꾸기', () => {
    test('한도만 보내고 바뀐 사용자를 받는다', async () => {
        const calls = stubHub(() => createDataResponse(RECORD))

        expect(await updateUserQuota({ userId: 'user-1', storageQuotaBytes: 0 })).toEqual(RECORD)
        expect(calls[0]).toMatchObject({ method: 'PATCH', path: '/api/admin/users/user-1', body: { storageQuotaBytes: 0 } })
    })

    test.each([-1, 1.5, Number.NaN])('한도 %p 는 보내지 않는다', async (storageQuotaBytes) => {
        const calls = stubHub(() => createDataResponse(RECORD))

        expect(updateUserQuota({ userId: 'user-1', storageQuotaBytes })).rejects.toThrow()
        expect(calls).toEqual([])
    })

    test('역할, 차단, 해제를 인증 서버의 주소로 보낸다', async () => {
        await setUserRoles({ userId: 'user-1', role: ['admin', 'editor'] })
        await banUser({ userId: 'user-1', banReason: ' 광고 ', banExpiresIn: 86_400 })
        await banUser({ userId: 'user-1' })
        await unbanUser('user-1')

        expect(respondToAuth.mock.calls).toEqual([
            ['/api/auth/admin/set-role', { userId: 'user-1', role: ['admin', 'editor'] }],
            ['/api/auth/admin/ban-user', { userId: 'user-1', banReason: '광고', banExpiresIn: 86_400 }],
            ['/api/auth/admin/ban-user', { userId: 'user-1' }],
            ['/api/auth/admin/unban-user', { userId: 'user-1' }],
        ])
    })

    test('무기한이 되는 0초 차단과 역할이 없는 저장은 보내지 않는다', async () => {
        expect(banUser({ userId: 'user-1', banExpiresIn: 0 })).rejects.toThrow()
        expect(setUserRoles({ userId: 'user-1', role: [] })).rejects.toThrow()
        expect(respondToAuth).not.toHaveBeenCalled()
    })

    test('인증 서버의 오류 코드를 잃지 않는다', async () => {
        respondToAuth.mockImplementation(async () => createAuthError(409, { code: 'LAST_ADMIN', message: 'last admin' }))
        expect(setUserRoles({ userId: 'user-1', role: ['user'] })).rejects.toMatchObject({ name: 'ApiError', code: 'LAST_ADMIN', status: 409 })
    })

    test('코드가 없는 401 과 끊긴 연결을 구분한다', async () => {
        respondToAuth.mockImplementationOnce(async () => createAuthError(401, {}))
        await expect(unbanUser('user-1')).rejects.toMatchObject({ code: 'UNAUTHORIZED' })

        respondToAuth.mockImplementationOnce(async () => Promise.reject(new TypeError('Failed to fetch')))
        await expect(unbanUser('user-1')).rejects.toMatchObject({ code: 'NETWORK' })
    })
})

describe('바꾼 뒤의 화면', () => {
    test('역할, 차단, 해제 뒤에 사용자와 세션을 함께 다시 읽는다', async () => {
        const queryClient = createStoredClient()
        const { result } = renderHook(() => ({ roles: useSetUserRoles(), ban: useBanUser(), unban: useUnbanUser() }), {
            wrapper: createQueryWrapper(queryClient),
        })
        const runs = [
            () => result.current.roles.mutateAsync({ userId: 'user-1', role: ['user'] }),
            () => result.current.ban.mutateAsync({ userId: 'user-1' }),
            () => result.current.unban.mutateAsync('user-1'),
        ]

        for (const run of runs) {
            queryClient.setQueryData(CONSOLE_QUERY_KEY.USERS.LIST({ page: 1 }), 'users')
            queryClient.setQueryData(CONSOLE_QUERY_KEY.USER_SESSIONS.LIST({ page: 1 }), 'sessions')
            await act(run)
            expect(readStale(queryClient)).toEqual({ users: true, sessions: true })
        }
        expect(showSuccess).toHaveBeenCalledTimes(3)
    })

    test.each([
        ['마지막 관리자의 권한은 뺄 수 없습니다.', 409, 'LAST_ADMIN'],
        ['권한이 없습니다.', 403, 'FORBIDDEN'],
        ['이미 없는 항목입니다.', 404, 'USER_NOT_FOUND'],
    ])('역할 변경의 실패를 "%s" 로 알린다', async (message, status, code) => {
        respondToAuth.mockImplementation(async () => createAuthError(status, { code, message: 'english' }))
        const queryClient = createStoredClient()
        const { result } = renderHook(() => useSetUserRoles(), { wrapper: createQueryWrapper(queryClient) })

        act(() => result.current.mutate({ userId: 'user-1', role: ['user'] }))
        await waitFor(() => expect(showError).toHaveBeenCalledWith(message))

        expect(readStale(queryClient)).toEqual({ users: status === 404, sessions: status === 404 })
    })

    test('한도는 사용자만 다시 읽고 문구를 끌 수 있다', async () => {
        stubHub(() => createDataResponse(RECORD))
        const queryClient = createStoredClient()
        const { result } = renderHook(() => useUpdateUserQuota({ successMessage: undefined }), { wrapper: createQueryWrapper(queryClient) })

        await act(async () => result.current.mutateAsync({ userId: 'user-1', storageQuotaBytes: 1 }))

        expect(readStale(queryClient)).toEqual({ users: true, sessions: false })
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('자기 자신을 차단한 이유를 알린다', async () => {
        respondToAuth.mockImplementation(async () => createAuthError(400, { code: 'YOU_CANNOT_BAN_YOURSELF' }))
        const { result } = renderHook(() => useBanUser(), { wrapper: createQueryWrapper(createStoredClient()) })

        act(() => result.current.mutate({ userId: 'user-1' }))
        await waitFor(() => expect(showError).toHaveBeenCalledWith('자기 자신은 차단할 수 없습니다.'))
    })
})

test.each([
    [null, '사유 없음'],
    [' ', '사유 없음'],
    ['No reason', '사유 없음'],
    ['광고', '광고'],
])('차단 사유 %p 를 "%s" 로 보인다', (reason, expected) => {
    expect(getBanReasonText(reason)).toBe(expected)
})
