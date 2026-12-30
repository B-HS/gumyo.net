import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { MutationCache, notifyManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import {
    mailboxAccountsQueryOptions,
    useCreateMailboxAccount,
    useDeleteMailboxAccount,
    useReorderMailboxAccounts,
    useTestMailboxAccount,
    useUpdateMailboxAccount,
} from '@entities/mailbox/mailbox-account.query'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const { ACCOUNTS } = QUERY_KEY.MAILBOX
const NEW_ACCOUNT = { provider: 'naver', email: 'a@example.com', credentials: { password: 'test' } } as const

const showGlobalError = mock()

let queryClient: QueryClient

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

const seedAccounts = () =>
    queryClient.setQueryData(
        ACCOUNTS,
        [1, 2, 3].map((id) => createMailboxAccount({ id })),
    )

const readAccountIds = () => queryClient.getQueryData(mailboxAccountsQueryOptions().queryKey)?.map(({ id }) => id)

const isInvalidated = () => queryClient.getQueryState(ACCOUNTS)?.isInvalidated

const useAccountChanges = () => ({
    create: useCreateMailboxAccount(),
    update: useUpdateMailboxAccount(),
    remove: useDeleteMailboxAccount(),
    test: useTestMailboxAccount(),
})

beforeEach(() => {
    showGlobalError.mockReset()
    queryClient = new QueryClient({
        mutationCache: new MutationCache({
            onError: (_error, _input, _snapshot, { meta }) => {
                if (!meta?.suppressErrorToast) showGlobalError()
            },
        }),
    })
})

afterEach(() => {
    mock.restore()
})

test('계정 목록을 읽는다', async () => {
    const accounts = [createMailboxAccount()]
    const calls = stubHub(() => createDataResponse(accounts))
    const result = render(() => useQuery(mailboxAccountsQueryOptions()))

    await waitFor(() => expect(result.current.data).toEqual(accounts))
    expect(calls[0]?.path).toBe('/api/mail/accounts')
})

describe('계정 변경', () => {
    test('추가, 수정, 삭제는 정한 주소로 보내고 목록을 다시 읽게 한다', async () => {
        const answers = new Map<string | undefined, object>([
            ['POST', { id: 4 }],
            ['PATCH', { updated: true }],
            ['DELETE', { deleted: true }],
        ])
        const calls = stubHub(({ method }) => createDataResponse(answers.get(method)))
        const result = render(useAccountChanges)

        const changes: (() => Promise<unknown>)[] = [
            async () => result.current.create.submit(NEW_ACCOUNT),
            async () => result.current.update.mutateAsync({ id: 1, changes: { isActive: false } }),
            async () => result.current.remove.mutateAsync(1),
        ]
        for (const change of changes) {
            seedAccounts()
            await act(change)
            expect(isInvalidated()).toBe(true)
        }

        expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
            { method: 'POST', path: '/api/mail/accounts', body: NEW_ACCOUNT },
            { method: 'PATCH', path: '/api/mail/accounts/1', body: { isActive: false } },
            { method: 'DELETE', path: '/api/mail/accounts/1', body: undefined },
        ])
    })

    test('추가할 때 보낸 비밀번호는 끝나면 바로 사라진다', async () => {
        stubHub(() => createDataResponse({ id: 4 }))
        const result = render(() => useCreateMailboxAccount())

        await act(async () => result.current.submit(NEW_ACCOUNT))
        await waitFor(() => expect(queryClient.getMutationCache().getAll()).toEqual([]))
    })

    test('연결 시험의 결과를 그대로 돌려준다', async () => {
        const answer = { success: false, error: 'login refused', imap: { success: false, error: 'login refused' }, smtp: { success: true } }
        const calls = stubHub(() => createDataResponse(answer))
        const result = render(() => useTestMailboxAccount())

        expect(await act(async () => result.current.mutateAsync(1))).toEqual(answer)
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/accounts/1/test' })
    })

    test('추가, 수정, 삭제, 연결 시험의 실패는 공통 알림으로 띄우지 않는다', async () => {
        const calls = stubHub(() => createErrorResponse(409, 'MAIL_ACCOUNT_EXISTS', 'Already connected'))
        const result = render(useAccountChanges)

        await act(async () => {
            await Promise.allSettled([
                result.current.create.submit(NEW_ACCOUNT),
                result.current.update.mutateAsync({ id: 1, changes: { displayName: null } }),
                result.current.remove.mutateAsync(1),
                result.current.test.mutateAsync(1),
            ])
        })

        expect(calls).toHaveLength(4)
        expect(showGlobalError).not.toHaveBeenCalled()
    })
})

describe('계정 순서', () => {
    test('응답 전에 순서를 바꾸고, 저장이 끝나면 다시 읽게 한다', async () => {
        const response = Promise.withResolvers<Response>()
        const calls = stubHub(() => response.promise)
        seedAccounts()
        const result = render(() => useReorderMailboxAccounts())

        act(() => result.current.mutate([3, 1]))
        await waitFor(() => expect(readAccountIds()).toEqual([3, 1, 2]))
        await waitFor(() => expect(calls[0]).toMatchObject({ method: 'PUT', path: '/api/mail/accounts/order', body: { accountIds: [3, 1] } }))
        expect(isInvalidated()).toBe(false)

        response.resolve(createDataResponse({ updated: true }))
        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect(isInvalidated()).toBe(true)
    })

    test('저장하지 못하면 순서를 되돌리고 공통 알림을 띄운다', async () => {
        stubHub(() => createErrorResponse(404, 'MAIL_ACCOUNT_NOT_FOUND', 'Account not found'))
        seedAccounts()
        const result = render(() => useReorderMailboxAccounts())

        act(() => result.current.mutate([2, 1, 3]))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(readAccountIds()).toEqual([1, 2, 3])
        expect(showGlobalError).toHaveBeenCalledTimes(1)
        expect(isInvalidated()).toBe(true)
    })
})
