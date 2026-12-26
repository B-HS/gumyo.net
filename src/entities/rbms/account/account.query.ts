'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { z } from 'zod'
import { ACCOUNT_API_PATH } from '@entities/rbms/account/account.query-options'
import { linkedAccountSchema, type NewAccountInput, type NewPasswordInput } from '@entities/rbms/account/account.schema'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'
import { type SignInInput } from '@entities/rbms/auth/auth.schema'
import { requireSameUser, ViewerChangedError } from '@entities/rbms/auth/require-same-user'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY, VIEWER_QUERY_KEYS } from '@shared/rbms/query/query-key'

const { queryKey: SESSION_QUERY_KEY } = sessionQueryOptions()
const LINK_API_PATH = `${ACCOUNT_API_PATH}/link`
const CHANGED_QUERY_KEYS = [RBMS_QUERY_KEY.ACCOUNT.ALL, SESSION_QUERY_KEY]

const useGiveAccount = <Input extends SignInInput>(path: string, userId: string) => {
    const t = useTranslations('pages.auth')
    const queryClient = useQueryClient()

    return useToastMutation({
        gcTime: 0,
        mutationFn: async (input: Input) => {
            await requireSameUser(queryClient, userId)
            return sendRbms(path, createApiDataSchema(linkedAccountSchema), { method: 'POST', body: input })
        },
        toErrorMessage: (error) => (error instanceof ViewerChangedError ? t(error.isSignedOut ? 'signedOutMeanwhile' : 'viewerChanged') : undefined),
        invalidate: CHANGED_QUERY_KEYS,
    })
}

/**
 * Links a game account to `userId`, who signed in with GitHub or Google. When somebody else is signed in by now, nothing is sent and a toast says so.
 * Other failures show no toast. The form shows them.
 */
export const useLinkAccount = (userId: string) => useGiveAccount<SignInInput>(LINK_API_PATH, userId)

/** Creates a game account for `userId`, who signed in with GitHub or Google. It fails in the same ways as `useLinkAccount`. */
export const useCreateAccount = (userId: string) => useGiveAccount<NewAccountInput>(ACCOUNT_API_PATH, userId)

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
