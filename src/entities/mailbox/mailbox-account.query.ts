'use client'

import { type QueryKey, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    createMailboxAccount,
    deleteMailboxAccount,
    getMailboxAccounts,
    getMailboxProviders,
    reorderMailboxAccounts,
    testMailboxAccount,
    testNewMailboxAccount,
    updateMailboxAccount,
} from '@entities/mailbox/mailbox-account.api'
import { fetchMailbox, MAILBOX_QUERY_DEFAULTS } from '@entities/mailbox/mailbox-request'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { sortMailboxAccounts } from '@entities/mailbox/sort-mailbox-accounts'
import { useSecretMutation } from '@shared/hooks/use-secret-mutation'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { QUERY_KEY } from '@shared/query/query-key'

const ACCOUNT_MUTATION_META = { suppressErrorToast: true }
const ACCOUNT_KEYS: readonly QueryKey[] = [QUERY_KEY.MAILBOX.ACCOUNTS]

export const mailboxAccountsQueryOptions = () =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.ACCOUNTS,
        queryFn: () => getMailboxAccounts(fetchMailbox),
    })

export const mailboxProvidersQueryOptions = () =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.PROVIDERS,
        queryFn: () => getMailboxProviders(fetchMailbox),
    })

const useAccountMutation = <Input, Output>(mutationFn: (input: Input) => Promise<Output>) => {
    const queryClient = useQueryClient()

    return useMutation({
        meta: ACCOUNT_MUTATION_META,
        mutationFn: (input: Input) => mutationFn(input),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.ACCOUNTS })
        },
    })
}

/** Adds an account. The password is forgotten as soon as `submit` settles. */
export const useCreateMailboxAccount = () => useSecretMutation({ mutationFn: createMailboxAccount, invalidate: ACCOUNT_KEYS })

export const useTestNewMailboxAccount = () => useSecretMutation({ mutationFn: testNewMailboxAccount })

export const useUpdateMailboxAccount = () => useAccountMutation(updateMailboxAccount)

export const useDeleteMailboxAccount = () => useAccountMutation(deleteMailboxAccount)

export const useTestMailboxAccount = () =>
    useMutation({ meta: ACCOUNT_MUTATION_META, mutationFn: (accountId: number) => testMailboxAccount(accountId) })

/** Saves the order of the accounts and shows it before the hub answers. */
export const useReorderMailboxAccounts = () => {
    const queryClient = useQueryClient()

    return useMutation(
        optimisticMutationOptions<MailboxAccount[], number[]>({
            queryClient,
            queryKey: QUERY_KEY.MAILBOX.ACCOUNTS,
            mutationFn: reorderMailboxAccounts,
            update: sortMailboxAccounts,
        }),
    )
}
