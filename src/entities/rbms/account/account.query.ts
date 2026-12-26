'use client'

import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { ACCOUNT_API_PATH } from '@entities/rbms/account/account.query-options'
import { linkedAccountSchema, type NewAccountInput, type NewPasswordInput } from '@entities/rbms/account/account.schema'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'
import { type SignInInput } from '@entities/rbms/auth/auth.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY, VIEWER_QUERY_KEYS } from '@shared/rbms/query/query-key'

const { queryKey: SESSION_QUERY_KEY } = sessionQueryOptions()
const LINK_API_PATH = `${ACCOUNT_API_PATH}/link`
const CHANGED_QUERY_KEYS = [RBMS_QUERY_KEY.ACCOUNT.ALL, SESSION_QUERY_KEY]

/** Links a game account to the user who signed in with GitHub or Google. Shows no toast. The form shows the failure. */
export const useLinkAccount = () =>
    useToastMutation({
        mutationFn: (input: SignInInput) => sendRbms(LINK_API_PATH, createApiDataSchema(linkedAccountSchema), { method: 'POST', body: input }),
        invalidate: CHANGED_QUERY_KEYS,
    })

/** Creates a game account for the user who signed in with GitHub or Google. Shows no toast. The form shows the failure. */
export const useCreateAccount = () =>
    useToastMutation({
        mutationFn: (input: NewAccountInput) => sendRbms(ACCOUNT_API_PATH, createApiDataSchema(linkedAccountSchema), { method: 'POST', body: input }),
        invalidate: CHANGED_QUERY_KEYS,
    })

/**
 * Takes the game account off the user and forgets the data of that account, which the same user cannot read any more.
 * It needs a recent sign-in, or else fails with `SESSION_NOT_FRESH`. Shows no toast.
 */
export const useUnlinkAccount = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: () => sendRbms(LINK_API_PATH, z.void(), { method: 'DELETE' }),
        invalidate: CHANGED_QUERY_KEYS,
        onSuccess: () =>
            VIEWER_QUERY_KEYS.filter((queryKey) => queryKey !== RBMS_QUERY_KEY.ACCOUNT.ALL).forEach((queryKey) =>
                queryClient.removeQueries({ queryKey }),
            ),
    })
}

/**
 * Sets the password of the linked game account, which also revokes its tokens unless `revoke_others` is `false`.
 * It needs a recent sign-in, or else fails with `SESSION_NOT_FRESH`. Shows no toast.
 * The cache drops the password as soon as the caller resets the finished request.
 */
export const useSetAccountPassword = () =>
    useToastMutation({
        gcTime: 0,
        mutationFn: (input: NewPasswordInput) => sendRbms(`${ACCOUNT_API_PATH}/password`, z.void(), { method: 'PUT', body: input }),
        invalidate: [...CHANGED_QUERY_KEYS, RBMS_QUERY_KEY.TOKEN.LIST],
    })
