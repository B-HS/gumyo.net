'use client'

import { queryOptions, skipToken, useQueries } from '@tanstack/react-query'
import { z } from 'zod'
import { MAILBOX_QUERY_DEFAULTS, requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxFolderSchema } from '@entities/mailbox/mailbox.schema'
import { QUERY_KEY } from '@shared/query/query-key'

const mailboxFolderListSchema = z.array(mailboxFolderSchema)

export const mailboxFoldersQueryOptions = (accountId: number | undefined) =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.FOLDERS.LIST(accountId),
        queryFn: accountId ? () => requestMailbox('/folders', mailboxFolderListSchema, { query: { accountId } }) : skipToken,
    })

/** Reads the folders of several accounts as one record by account ID. `refetch` repeats only the failed requests. */
export const useMailboxFolderMap = (accountIds: number[]) =>
    useQueries({
        queries: accountIds.map(mailboxFoldersQueryOptions),
        combine: (results) => ({
            data: Object.fromEntries(accountIds.map((accountId, index) => [accountId, results[index]?.data ?? []])),
            isLoading: results.some(({ isLoading }) => isLoading),
            isError: results.some(({ isError }) => isError),
            isRefetching: results.some(({ isRefetching }) => isRefetching),
            refetch: async () => Promise.all(results.filter(({ isError }) => isError).map(({ refetch }) => refetch())),
        }),
    })
