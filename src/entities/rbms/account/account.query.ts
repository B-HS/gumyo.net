'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { z } from 'zod'
import { ACCOUNT_API_PATH } from '@entities/rbms/account/account.query-options'
import { linkedAccountSchema, type NewAccountInput, type NewPasswordInput } from '@entities/rbms/account/account.schema'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'
import { type SignInInput } from '@entities/rbms/auth/auth.schema'
import { isViewerChanged, requireSameUser, ViewerChangedError } from '@entities/rbms/auth/require-same-user'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { HUB_VIEWER_HEADER } from '@shared/constants/hub-viewer'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { removeGameAccountQueries } from '@shared/rbms/query/remove-game-account-queries'

const { queryKey: SESSION_QUERY_KEY } = sessionQueryOptions()
const LINK_API_PATH = `${ACCOUNT_API_PATH}/link`
const CHANGED_QUERY_KEYS = [RBMS_QUERY_KEY.ACCOUNT.ALL, SESSION_QUERY_KEY]

/** The user whom the page shows. `mark` is the one that the hub gave with the account. */
type ShownUser = { userId: string; mark: string }

const useViewerChangeMessage = () => {
    const t = useTranslations()

    return (error: unknown) => {
        if (!isViewerChanged(error)) return undefined
        return t(error instanceof ViewerChangedError && error.isSignedOut ? 'pages.auth.signedOutMeanwhile' : 'server.error.VIEWER_CHANGED')
    }
}

/**
 * Returns a function that sends a change while the user on screen is still signed in. The hub may notice that somebody signed in right after that check,
 * and the session is then read again, so that the screen follows whoever is signed in.
 */
const useSendAsShownUser = ({ userId, mark }: ShownUser) => {
    const queryClient = useQueryClient()

    return async <Answer>(send: (headers: Record<string, string>) => Promise<Answer>) => {
        await requireSameUser(queryClient, userId)
        try {
            return await send({ [HUB_VIEWER_HEADER]: mark })
        } catch (error) {
            if (isViewerChanged(error)) void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
            throw error
        }
    }
}

const useGiveAccount = <Input extends SignInInput>(path: string, user: ShownUser) => {
    const sendAsShownUser = useSendAsShownUser(user)
    const toErrorMessage = useViewerChangeMessage()

    return useToastMutation({
        gcTime: 0,
        mutationFn: (input: Input) =>
            sendAsShownUser((headers) => sendRbms(path, createApiDataSchema(linkedAccountSchema), { method: 'POST', body: input, headers })),
        toErrorMessage,
        invalidate: CHANGED_QUERY_KEYS,
    })
}

/**
 * Links a game account to the user on screen, who signed in with GitHub or Google. When somebody else is signed in by now, nothing is sent and a toast says so.
 * Other failures show no toast. The form shows them.
 */
export const useLinkAccount = (user: ShownUser) => useGiveAccount<SignInInput>(LINK_API_PATH, user)

/** Creates a game account for the user on screen, who signed in with GitHub or Google. It fails in the same ways as `useLinkAccount`. */
export const useCreateAccount = (user: ShownUser) => useGiveAccount<NewAccountInput>(ACCOUNT_API_PATH, user)

/**
 * Takes the game account off the user on screen and forgets the data of that account, which the same user cannot read any more.
 * It needs a recent sign-in, or else fails with `SESSION_NOT_FRESH`. Shows a toast only when somebody else is signed in by now, in which case nothing is sent.
 */
export const useUnlinkAccount = (user: ShownUser) => {
    const queryClient = useQueryClient()
    const sendAsShownUser = useSendAsShownUser(user)
    const toErrorMessage = useViewerChangeMessage()

    return useToastMutation({
        mutationFn: () => sendAsShownUser((headers) => sendRbms(LINK_API_PATH, z.void(), { method: 'DELETE', headers })),
        toErrorMessage,
        invalidate: CHANGED_QUERY_KEYS,
        onSuccess: () => removeGameAccountQueries(queryClient),
    })
}

/**
 * Sets the password of the game account of the user on screen, which also revokes its tokens unless `revoke_others` is `false`. It fails in the same ways as `useUnlinkAccount`.
 * The cache drops the password as soon as the caller resets the finished request.
 */
export const useSetAccountPassword = (user: ShownUser) => {
    const sendAsShownUser = useSendAsShownUser(user)
    const toErrorMessage = useViewerChangeMessage()

    return useToastMutation({
        gcTime: 0,
        mutationFn: (input: NewPasswordInput) =>
            sendAsShownUser((headers) => sendRbms(`${ACCOUNT_API_PATH}/password`, z.void(), { method: 'PUT', body: input, headers })),
        toErrorMessage,
        invalidate: [...CHANGED_QUERY_KEYS, RBMS_QUERY_KEY.TOKEN.LIST],
    })
}
