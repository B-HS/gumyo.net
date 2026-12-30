import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getAdminMailAccount, getAdminMailAccounts, setMailAccountActivity, startMailSync } from '@entities/gumyo/mail-account/mail-account.api'
import { type AdminMailAccountListQuery, MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'
import {
    createMailboxAccount,
    deleteMailboxAccount,
    getMailboxAccount,
    getMailboxAccounts,
    getMailboxFolders,
    getMailboxProviders,
    reorderMailboxAccounts,
    testMailboxAccount,
    testNewMailboxAccount,
    updateMailboxAccount,
    updateMailboxConnection,
} from '@entities/mailbox/mailbox-account.api'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { sortMailboxAccounts } from '@entities/mailbox/sort-mailbox-accounts'
import type { HubRequest } from '@shared/api/client-fetch'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { useSecretMutation } from '@shared/hooks/use-secret-mutation'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'

const OWN_LIST_KEY = CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.LIST({ scope: 'own' })
const ORDER_SCOPE = { id: 'mail-account-order' }

const MAILBOX_KEYS = [
    CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL,
    CONSOLE_QUERY_KEY.MAIL_FOLDERS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_STATUS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_SESSIONS.ALL,
]
const SYNC_START_KEYS = [
    CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_STATUS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_SESSIONS.ALL,
]

const toErrorMessage = (fallback: string) => (error: Error) => getConsoleErrorMessage(error, fallback, MAIL_ERROR_MESSAGE)

export const adminMailAccountListQueryOptions = (query: AdminMailAccountListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.LIST({ scope: 'all', ...query }),
        queryFn: () => getAdminMailAccounts(query, request),
    })

export const adminMailAccountQueryOptions = (id: number, request?: HubRequest) =>
    queryOptions({
        queryKey: [...CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.DETAIL(id), 'all'] as const,
        queryFn: () => getAdminMailAccount(id, request),
    })

export const ownMailAccountListQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: OWN_LIST_KEY, queryFn: () => getMailboxAccounts(request) })

export const ownMailAccountQueryOptions = (id: number, request?: HubRequest) =>
    queryOptions({
        queryKey: [...CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.DETAIL(id), 'own'] as const,
        queryFn: () => getMailboxAccount(id, request),
    })

/** Reads the folders of one own account. The hub has no list for all accounts at once. */
export const mailFoldersQueryOptions = (accountId: number, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_FOLDERS.LIST({ accountId }),
        queryFn: () => getMailboxFolders(accountId, request),
    })

export const mailProvidersQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: [...CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL, 'providers'] as const,
        queryFn: () => getMailboxProviders(request),
    })

/** Turns the account of any user on or off. */
export const useSetMailAccountActivity = () =>
    useToastMutation({
        mutationFn: setMailAccountActivity,
        invalidate: [CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL],
        successMessage: ({ isActive }) => (isActive ? '메일 계정을 다시 켰습니다.' : '메일 계정의 사용을 중지했습니다.'),
        toErrorMessage: toErrorMessage('메일 계정을 바꾸지 못했습니다.'),
    })

/** Starts to synchronize the account of any user. The hub answers before it ends, so how it went is only found in the records. */
export const useStartMailSync = () =>
    useToastMutation({
        mutationFn: startMailSync,
        invalidate: SYNC_START_KEYS,
        successMessage: ({ state }) => (state === 'started' ? '동기화를 시작했습니다.' : '이미 동기화 중입니다.'),
        toErrorMessage: toErrorMessage('동기화를 시작하지 못했습니다.'),
    })

export const useCreateMailAccount = () => useSecretMutation({ mutationFn: createMailboxAccount, invalidate: MAILBOX_KEYS })

export const useTestNewMailAccount = () => useSecretMutation({ mutationFn: testNewMailboxAccount })

export const useTestMailAccount = () =>
    useToastMutation({ mutationFn: testMailboxAccount, toErrorMessage: toErrorMessage('연결을 확인하지 못했습니다.') })

/** Saves the name, the signature or the state of an own account. It shows no toast, so the form has to show how it ended. */
export const useUpdateMailAccount = () => useToastMutation({ mutationFn: updateMailboxAccount, invalidate: [CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL] })

/** Changes how an own account is reached. The hub drops the stored mail when it becomes another mailbox. */
export const useUpdateMailConnection = () => useSecretMutation({ mutationFn: updateMailboxConnection, invalidate: MAILBOX_KEYS })

/** Deletes an own account. Its open screen is not read again, because that would only answer 404. Leave it in `onDeleted`. */
export const useDeleteMailAccount = (onDeleted?: () => void) =>
    useToastMutation({
        mutationFn: deleteMailboxAccount,
        invalidate: MAILBOX_KEYS,
        refetchType: 'none',
        onSuccess: onDeleted,
        successMessage: '메일 계정을 삭제했습니다.',
        toErrorMessage: toErrorMessage('메일 계정을 삭제하지 못했습니다.'),
    })

/** Moves the accounts at once and saves the order behind. Pass the IDs of all accounts. */
export const useReorderMailAccounts = () => {
    const queryClient = useQueryClient()

    return useMutation({
        ...optimisticMutationOptions<MailboxAccount[], readonly number[]>({
            queryClient,
            queryKey: OWN_LIST_KEY,
            mutationFn: reorderMailboxAccounts,
            update: sortMailboxAccounts,
            onError: (error) => toast.error(toErrorMessage('순서를 저장하지 못했습니다.')(error)),
        }),
        scope: ORDER_SCOPE,
    })
}
