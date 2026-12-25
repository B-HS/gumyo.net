'use client'

import { queryOptions, skipToken, useMutation, useQueryClient } from '@tanstack/react-query'
import { MAILBOX_QUERY_DEFAULTS, requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxHistoricalSyncSchema, mailboxSyncSchema, mailboxSyncStatusSchema } from '@entities/mailbox/mailbox.schema'
import type { SyncMailboxHistoryParams, SyncMailboxParams } from '@entities/mailbox/mailbox.type'
import { QUERY_KEY } from '@shared/query/query-key'

const SYNC_STATUS_POLL_MS = 3000

/** Reads the sync state of one account, again every 3 seconds while older messages are being fetched. */
export const mailboxSyncStatusQueryOptions = (accountId: number | undefined) =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.SYNC_STATUS(accountId),
        queryFn: accountId === undefined ? skipToken : () => requestMailbox('/sync/status', mailboxSyncStatusSchema, { query: { accountId } }),
        refetchInterval: ({ state }) => (state.data?.historicalSync?.status === 'running' ? SYNC_STATUS_POLL_MS : false),
    })

/** Fetches new messages. The answer has `isSkipped` and no changes when another sync of the account is running. */
export const useSyncMailbox = () => {
    const queryClient = useQueryClient()

    return useMutation({
        meta: { suppressErrorToast: true },
        mutationFn: (params: SyncMailboxParams) => requestMailbox('/sync', mailboxSyncSchema, { method: 'POST', body: params }),
        onSuccess: (_result, { accountId }) => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.MESSAGES.ALL })
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.FOLDERS.ALL })
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.ACCOUNTS })
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.SYNC_STATUS(accountId) })
        },
    })
}

/** Fetches one batch of older messages. Pass the `cursor` of the answer to get the next one. */
export const useSyncMailboxHistory = () =>
    useMutation({
        meta: { suppressErrorToast: true },
        mutationFn: (params: SyncMailboxHistoryParams) =>
            requestMailbox('/sync/historical', mailboxHistoricalSyncSchema, { method: 'POST', body: params }),
    })
