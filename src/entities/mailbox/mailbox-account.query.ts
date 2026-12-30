'use client'

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { MAILBOX_QUERY_DEFAULTS, requestMailbox } from '@entities/mailbox/mailbox-request'
import {
    type MailboxAccount,
    mailboxAccountCreatedSchema,
    mailboxAccountSchema,
    mailboxAccountTestSchema,
    mailboxAcknowledgementSchema,
} from '@entities/mailbox/mailbox.schema'
import type { CreateMailboxAccountParams, UpdateMailboxAccountParams } from '@entities/mailbox/mailbox.type'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { QUERY_KEY } from '@shared/query/query-key'

type AccountUpdate = { accountId: number; params: UpdateMailboxAccountParams }

const ACCOUNT_MUTATION_META = { suppressErrorToast: true }

const mailboxAccountListSchema = z.array(mailboxAccountSchema)

export const mailboxAccountsQueryOptions = () =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.ACCOUNTS,
        queryFn: () => requestMailbox('/accounts', mailboxAccountListSchema),
    })

const useAccountMutation = <Input, Output>(mutationFn: (input: Input) => Promise<Output>, { gcTime }: { gcTime?: number } = {}) => {
    const queryClient = useQueryClient()

    return useMutation({
        meta: ACCOUNT_MUTATION_META,
        mutationFn: (input: Input) => mutationFn(input),
        gcTime,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: QUERY_KEY.MAILBOX.ACCOUNTS })
        },
    })
}

/** Adds an account. The input can hold a password, so the caller has to reset the finished request, and the cache then drops it at once. */
export const useCreateMailboxAccount = () =>
    useAccountMutation(
        (params: CreateMailboxAccountParams) => requestMailbox('/accounts', mailboxAccountCreatedSchema, { method: 'POST', body: params }),
        { gcTime: 0 },
    )

export const useUpdateMailboxAccount = () =>
    useAccountMutation(({ accountId, params }: AccountUpdate) =>
        requestMailbox(`/accounts/${accountId}`, mailboxAcknowledgementSchema, { method: 'PATCH', body: params }),
    )

export const useDeleteMailboxAccount = () =>
    useAccountMutation((accountId: number) => requestMailbox(`/accounts/${accountId}`, mailboxAcknowledgementSchema, { method: 'DELETE' }))

/** Tries to sign in to the mail server. A refused sign-in resolves with `success: false`. */
export const useTestMailboxAccount = () =>
    useMutation({
        meta: ACCOUNT_MUTATION_META,
        mutationFn: (accountId: number) => requestMailbox(`/accounts/${accountId}/test`, mailboxAccountTestSchema, { method: 'POST' }),
    })

export const sortMailboxAccounts = (accounts: MailboxAccount[], accountIds: number[]) => {
    const positions = new Map(accountIds.map((id, index) => [id, index]))
    const getPosition = ({ id }: MailboxAccount) => positions.get(id) ?? accountIds.length
    return accounts.toSorted((first, second) => getPosition(first) - getPosition(second))
}

/** Saves the order of the accounts and shows it before the hub answers. */
export const useReorderMailboxAccounts = () => {
    const queryClient = useQueryClient()

    return useMutation(
        optimisticMutationOptions<MailboxAccount[], number[]>({
            queryClient,
            queryKey: QUERY_KEY.MAILBOX.ACCOUNTS,
            mutationFn: (accountIds) => requestMailbox('/accounts/order', mailboxAcknowledgementSchema, { method: 'PUT', body: { accountIds } }),
            update: sortMailboxAccounts,
        }),
    )
}
