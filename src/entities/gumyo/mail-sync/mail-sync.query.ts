import { type QueryKey, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'
import { getAdminMailSyncLogs, getMailSyncSessions, getOwnMailSyncLogs } from '@entities/gumyo/mail-sync/mail-sync.api'
import type { AdminMailSyncLogListQuery, MailSyncSessionListQuery, OwnMailSyncLogListQuery } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { getMailboxSyncStatus, getMailboxSyncStatuses, syncMailbox, syncMailboxHistory } from '@entities/mailbox/mailbox-sync.api'
import type { MailboxHistoryParams, MailboxSyncResult, MailboxSyncStatus } from '@entities/mailbox/mailbox-sync.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { formatCount } from '@shared/ui/format-count'

const POLLING_INTERVAL_MS = 5000

const SYNC_KEYS = [
    CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL,
    CONSOLE_QUERY_KEY.MAIL_FOLDERS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_STATUS.ALL,
    CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.ALL,
]
const HISTORY_KEYS = [CONSOLE_QUERY_KEY.MAIL_SYNC_STATUS.ALL, CONSOLE_QUERY_KEY.MAIL_SYNC_SESSIONS.ALL]

const getPollingInterval = (statuses: readonly MailboxSyncStatus[] = []) =>
    statuses.some(({ lastSyncStatus }) => lastSyncStatus === 'running') ? POLLING_INTERVAL_MS : false

const createSyncMessage = ({ added, isSkipped }: MailboxSyncResult) => {
    if (isSkipped) return '이미 동기화 중입니다.'
    return added > 0 ? `새 메일 ${formatCount(added)}통을 받았습니다.` : '새 메일이 없습니다.'
}

/** Reads how the own accounts were synchronized, every five seconds while one of them is being synchronized and the window is visible. */
export const mailSyncStatusListQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_SYNC_STATUS.LIST({}),
        queryFn: () => getMailboxSyncStatuses(request),
        refetchInterval: ({ state }) => getPollingInterval(state.data),
    })

export const mailSyncStatusQueryOptions = (accountId: number, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_SYNC_STATUS.DETAIL(accountId),
        queryFn: () => getMailboxSyncStatus(accountId, request),
        refetchInterval: ({ state }) => getPollingInterval(state.data && [state.data]),
    })

export const ownMailSyncLogListQueryOptions = (query: OwnMailSyncLogListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.LIST({ scope: 'own', ...query }),
        queryFn: () => getOwnMailSyncLogs(query, request),
    })

export const adminMailSyncLogListQueryOptions = (query: AdminMailSyncLogListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.LIST({ scope: 'all', ...query }),
        queryFn: () => getAdminMailSyncLogs(query, request),
    })

export const mailSyncSessionListQueryOptions = (query: MailSyncSessionListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_SYNC_SESSIONS.LIST(query),
        queryFn: () => getMailSyncSessions(query, request),
    })

const useSettledRefetch = (queryKeys: readonly QueryKey[]) => {
    const queryClient = useQueryClient()
    return () => queryKeys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }))
}

/** Synchronizes one own account. A failed one leaves a record too, so everything is read again either way. */
export const useSyncMail = () =>
    useMutation({
        mutationFn: (accountId: number) => syncMailbox({ accountId }),
        networkMode: 'always',
        onSuccess: (result) => toast.success(createSyncMessage(result)),
        onError: (error) => toast.error(getConsoleErrorMessage(error, '동기화하지 못했습니다.', MAIL_ERROR_MESSAGE)),
        onSettled: useSettledRefetch(SYNC_KEYS),
    })

/** Fetches one batch of older mail. The caller asks for the next one and shows the failure, because it stops there. */
export const useSyncMailHistory = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (params: MailboxHistoryParams) => syncMailboxHistory(params),
        networkMode: 'always',
        onSettled: (_batch, _error, { accountId }) =>
            [CONSOLE_QUERY_KEY.MAIL_FOLDERS.LIST({ accountId }), ...HISTORY_KEYS].forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
    })
}
