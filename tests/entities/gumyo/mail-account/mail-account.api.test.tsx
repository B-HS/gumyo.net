import { afterEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { NewMailboxAccount } from '@entities/mailbox/mailbox-connection.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const { getAdminMailAccount, getAdminMailAccounts } = await import('@entities/gumyo/mail-account/mail-account.api')
const { getMailboxAccount, getMailboxFolders, getMailboxProviders, updateMailboxAccount, updateMailboxConnection } =
    await import('@entities/mailbox/mailbox-account.api')
const {
    ownMailAccountListQueryOptions,
    useCreateMailAccount,
    useDeleteMailAccount,
    useReorderMailAccounts,
    useStartMailSync,
    useTestNewMailAccount,
} = await import('@entities/gumyo/mail-account/mail-account.query')

const AT = '2026-12-25T00:30:00.000Z'
const PASSWORD = 'mail-password-for-test'
const overview = {
    id: 7,
    userId: 'u1',
    userEmail: 'user@example.test',
    provider: 'imap',
    email: 'me@mail.test',
    isActive: true,
    lastSyncAt: null,
    lastSyncStatus: 'pending',
    lastError: null,
    folderCount: 1,
    messageCount: 3,
    createdAt: AT,
}
const folder = { id: 1, name: 'INBOX', type: 'inbox', messageCount: 3, unreadCount: 1 }
const ownAccount = {
    id: 7,
    provider: 'imap',
    email: 'me@mail.test',
    displayName: null,
    signature: null,
    isActive: true,
    lastSyncAt: AT,
    lastSyncStatus: 'error',
    createdAt: AT,
    updatedAt: AT,
}
const connection = {
    username: 'me',
    hasPassword: true,
    imapHost: 'imap.mail.test',
    imapPort: 993,
    imapTls: true,
    smtpHost: 'smtp.mail.test',
    smtpPort: 587,
    smtpTls: true,
}
const newAccount: NewMailboxAccount = {
    provider: 'imap',
    email: 'me@mail.test',
    credentials: { password: PASSWORD },
    imapHost: 'imap.mail.test',
    smtpHost: 'smtp.mail.test',
}

const render = <Result,>(useHook: () => Result, queryClient = new QueryClient()) => ({
    queryClient,
    result: renderHook(useHook, { wrapper: createQueryWrapper(queryClient) }).result,
})

const readMutations = (queryClient: QueryClient) =>
    JSON.stringify(
        queryClient
            .getMutationCache()
            .getAll()
            .map(({ state }) => state),
    )

afterEach(() => mock.restore())

describe('메일 계정 조회', () => {
    test('관리자 목록은 조건을 쿼리로 보내고 쪽 목록을 받는다', async () => {
        const pagination = { page: 2, limit: 20, total: 21, totalPages: 2 }
        const calls = stubHub(() => Response.json({ success: true, data: [overview], pagination }))

        expect(await getAdminMailAccounts({ q: 'me', isActive: false, lastSyncStatus: 'error', page: 2 })).toMatchObject({
            data: [overview],
            pagination,
        })
        expect(calls[0]?.path).toBe('/api/mail/admin/accounts?q=me&isActive=false&lastSyncStatus=error&page=2')
    })

    test('상세는 폴더와 연결 정보를 받고, 모르는 칸은 버린다', async () => {
        stubHub(({ path }) =>
            createDataResponse(
                path.includes('/admin/')
                    ? { ...overview, folders: [{ ...folder, lastReceivedAt: AT }] }
                    : { ...ownAccount, connection: { ...connection, password: PASSWORD } },
            ),
        )

        expect((await getAdminMailAccount(7)).folders).toEqual([{ ...folder, lastReceivedAt: AT }])
        expect((await getMailboxAccount(7)).connection).toEqual(connection)
    })

    test('폴더는 계정을 정해 읽고, 서버 주소가 없는 제공자도 읽는다', async () => {
        const calls = stubHub(({ path }) =>
            createDataResponse(
                path.startsWith('/api/mail/folders')
                    ? [{ ...folder, accountId: 7, remoteFolderId: 'INBOX', syncCursor: null }]
                    : [
                          { id: 'gmail', method: 'oauth', isAvailable: false, imap: null, smtp: null },
                          {
                              id: 'imap',
                              method: 'password',
                              isAvailable: true,
                              imap: { host: null, port: 993, tls: true },
                              smtp: { host: null, port: 587, tls: true },
                          },
                      ],
            ),
        )

        expect(await getMailboxFolders(7)).toEqual([{ ...folder, type: 'inbox', accountId: 7, remoteFolderId: 'INBOX', parentId: null }])
        expect(calls[0]?.path).toBe('/api/mail/folders?accountId=7')
        expect((await getMailboxProviders()).map(({ id, isAvailable }) => [id, isAvailable])).toEqual([
            ['gmail', false],
            ['imap', true],
        ])
    })
})

describe('메일 계정 변경', () => {
    test('비운 이름은 null 로, 바꾸지 않은 값은 빼고 보낸다', async () => {
        const calls = stubHub(() => createDataResponse({ updated: true }))

        await updateMailboxAccount({ id: 7, changes: { displayName: null } })
        await updateMailboxConnection({ id: 7, changes: { smtpTls: true } })
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/mail/accounts/7', { displayName: null }],
            ['PATCH', '/api/mail/accounts/7/connection', { smtpTls: true }],
        ])
    })

    test('관리자의 동기화는 시작한 것과 이미 도는 것을 나누어 알린다', async () => {
        const states = ['started', 'already-running']
        stubHub(() => Response.json({ success: true, data: { accountId: 7, state: states.shift() } }, { status: 202 }))
        const { result } = render(useStartMailSync)

        await act(() => result.current.mutateAsync(7))
        await act(() => result.current.mutateAsync(7))
        expect(showSuccess.mock.calls).toEqual([['동기화를 시작했습니다.'], ['이미 동기화 중입니다.']])
    })

    test('꺼진 계정의 동기화는 이유를 알린다', async () => {
        stubHub(() => createErrorResponse(409, 'MAIL_ACCOUNT_INACTIVE', 'inactive'))
        const { result } = render(useStartMailSync)

        await act(async () => result.current.mutate(7))
        await waitFor(() => expect(showError).toHaveBeenCalledWith('사용이 중지된 계정입니다. 다시 켠 뒤 시도하세요.'))
    })

    test('순서는 바로 바꾸고 번호 전체를 보내며, 실패하면 되돌린다', async () => {
        const accounts = [ownAccount, { ...ownAccount, id: 8 }]
        const answer = Promise.withResolvers<Response>()
        const calls = stubHub(({ method }) => (method === 'PUT' ? answer.promise : createDataResponse(accounts)))
        const { result } = render(() => ({ list: useQuery(ownMailAccountListQueryOptions()), reorder: useReorderMailAccounts() }))
        const readIds = () => result.current.list.data?.map(({ id }) => id)
        await waitFor(() => expect(readIds()).toEqual([7, 8]))

        await act(async () => result.current.reorder.mutate([8, 7]))
        await waitFor(() => expect(readIds()).toEqual([8, 7]))
        expect(calls.find(({ method }) => method === 'PUT')).toMatchObject({ path: '/api/mail/accounts/order', body: { accountIds: [8, 7] } })

        await act(async () => answer.resolve(createErrorResponse(500, 'INTERNAL_ERROR', 'failed')))
        await waitFor(() => expect(readIds()).toEqual([7, 8]))
        expect(showError).toHaveBeenCalledWith('순서를 저장하지 못했습니다.')
    })

    test('지운 계정의 열린 화면은 다시 읽지 않고 낡은 것으로만 표시한다', async () => {
        const calls = stubHub(({ method }) => createDataResponse(method === 'DELETE' ? { deleted: true } : [ownAccount]))
        const leave = mock()
        const { result } = render(() => ({ list: useQuery(ownMailAccountListQueryOptions()), remove: useDeleteMailAccount(leave) }))
        await waitFor(() => expect(result.current.list.isSuccess).toBe(true))

        await act(() => result.current.remove.mutateAsync(7))
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['GET', '/api/mail/accounts'],
            ['DELETE', '/api/mail/accounts/7'],
        ])
        expect(result.current.list.isStale).toBe(true)
        expect(leave).toHaveBeenCalledTimes(1)
    })
})

describe('비밀번호', () => {
    test('계정을 만들면 본문에만 보내고, 끝나면 캐시에 남기지 않는다', async () => {
        const answer = Promise.withResolvers<Response>()
        const calls = stubHub(() => answer.promise)
        const { queryClient, result } = render(useCreateMailAccount)
        queryClient.setQueryData(CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.LIST({ scope: 'own' }), [])

        const submitted = result.current.submit(newAccount)
        await waitFor(() => expect(result.current.isPending).toBe(true))
        await act(async () => {
            answer.resolve(createDataResponse({ id: 9 }))
            await submitted
        })

        expect(await submitted).toEqual({ id: 9 })
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/accounts', body: newAccount })
        expect(calls[0]?.path).not.toContain(PASSWORD)
        await waitFor(() => expect(result.current.isPending).toBe(false))
        await waitFor(() => expect(readMutations(queryClient)).toBe('[]'))
        expect(queryClient.getQueryState(CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.LIST({ scope: 'own' }))?.isInvalidated).toBe(true)
    })

    test('거절되면 오류를 넘기고 비밀번호는 남기지 않는다', async () => {
        stubHub(() => createErrorResponse(409, 'MAIL_ACCOUNT_ALREADY_EXISTS', 'exists'))
        const { queryClient, result } = render(useCreateMailAccount)

        const error = await act(() => result.current.submit(newAccount).catch((reason: unknown) => reason))
        expect(error).toMatchObject({ code: 'MAIL_ACCOUNT_ALREADY_EXISTS', status: 409 })
        await waitFor(() => expect(readMutations(queryClient)).toBe('[]'))
    })

    test('저장 전 확인은 받기와 보내기의 결과를 따로 돌려준다', async () => {
        const tested = { success: false, error: 'refused', imap: { success: true }, smtp: { success: false, error: 'refused' } }
        const calls = stubHub(() => createDataResponse(tested))
        const { queryClient, result } = render(useTestNewMailAccount)

        expect(await act(() => result.current.submit(newAccount))).toEqual(tested)
        expect(calls[0]?.path).toBe('/api/mail/accounts/test')
        await waitFor(() => expect(readMutations(queryClient)).toBe('[]'))
    })
})
