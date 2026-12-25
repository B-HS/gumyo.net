import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
    createMailAccount,
    deleteMailAccount,
    getAdminMailAccount,
    getAdminMailAccounts,
    getMailFolders,
    getMailProviders,
    getOwnMailAccount,
    getOwnMailAccounts,
    reorderMailAccounts,
    setMailAccountActivity,
    startMailSync,
    testMailAccount,
    testNewMailAccount,
    updateMailAccount,
    updateMailConnection,
} from '@entities/gumyo/mail-account/mail-account.api'
import { type AdminMailAccountListQuery, MAIL_ERROR_MESSAGE, type OwnMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { useSecretMutation } from '@shared/gumyo/hooks/use-secret-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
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

const sortByIds = (accounts: readonly OwnMailAccount[], ids: readonly number[]) =>
    accounts.toSorted((first, second) => ids.indexOf(first.id) - ids.indexOf(second.id))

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
    queryOptions({ queryKey: OWN_LIST_KEY, queryFn: () => getOwnMailAccounts(request) })

export const ownMailAccountQueryOptions = (id: number, request?: HubRequest) =>
    queryOptions({
        queryKey: [...CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.DETAIL(id), 'own'] as const,
        queryFn: () => getOwnMailAccount(id, request),
    })

/** Reads the folders of one own account. The hub has no list for all accounts at once. */
export const mailFoldersQueryOptions = (accountId: number, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_FOLDERS.LIST({ accountId }),
        queryFn: () => getMailFolders(accountId, request),
    })

export const mailProvidersQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: [...CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL, 'providers'] as const,
        queryFn: () => getMailProviders(request),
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

export const useCreateMailAccount = () => useSecretMutation({ mutationFn: createMailAccount, invalidate: MAILBOX_KEYS })

export const useTestNewMailAccount = () => useSecretMutation({ mutationFn: testNewMailAccount })

export const useTestMailAccount = () =>
    useToastMutation({ mutationFn: testMailAccount, toErrorMessage: toErrorMessage('연결을 확인하지 못했습니다.') })

/** Saves the name, the signature or the state of an own account. It shows no toast, so the form has to show how it ended. */
export const useUpdateMailAccount = () => useToastMutation({ mutationFn: updateMailAccount, invalidate: [CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL] })

/** Changes how an own account is reached. The hub drops the stored mail when it becomes another mailbox. */
export const useUpdateMailConnection = () => useSecretMutation({ mutationFn: updateMailConnection, invalidate: MAILBOX_KEYS })

/** Deletes an own account. Its open screen is not read again, because that would only answer 404. Leave it in `onDeleted`. */
export const useDeleteMailAccount = (onDeleted?: () => void) =>
    useToastMutation({
        mutationFn: deleteMailAccount,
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
        ...optimisticMutationOptions<OwnMailAccount[], readonly number[]>({
            queryClient,
            queryKey: OWN_LIST_KEY,
            mutationFn: reorderMailAccounts,
            update: sortByIds,
            onError: (error) => toast.error(toErrorMessage('순서를 저장하지 못했습니다.')(error)),
        }),
        scope: ORDER_SCOPE,
    })
}
