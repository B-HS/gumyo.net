'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { z } from 'zod'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'
import { signedInPlayerSchema, type SignInInput, type SignUpInput } from '@entities/rbms/auth/auth.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'

const { queryKey: SESSION_QUERY_KEY } = sessionQueryOptions()

/**
 * Reads who is signed in. It is pending until React has hydrated and the first request has answered or failed.
 * A failed request counts as signed out, but a known user stays when a later request fails.
 */
export const useSessionUser = () => {
    const { data: session, failureCount, errorUpdateCount } = useQuery(sessionQueryOptions())
    const isHydrated = useIsHydrated()
    const hasAnswer = session !== undefined || failureCount > 0 || errorUpdateCount > 0

    return isHydrated && hasAnswer ? { user: session?.user ?? null, isPending: false } : { user: null, isPending: true }
}

/**
 * Whether the browser is still signed in as the user whom the server drew the page for. It stays `true` until a session has been read,
 * also when that fails, and turns `false` once the session ends or changes, also in another tab.
 * @param initialLoginId - the game account that the page was drawn for. Pass it where the page shows the data of that account, so that unlinking or changing it counts too
 */
export const useIsSameViewer = (initialUserId: string, initialLoginId?: string) => {
    const { data: session } = useQuery(sessionQueryOptions())
    const isHydrated = useIsHydrated()
    if (!isHydrated || session === undefined) return true

    return session?.user.id === initialUserId && (initialLoginId === undefined || session.user.loginId === initialLoginId)
}

const useStartSession = <Input>(path: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        gcTime: 0,
        mutationFn: (input: Input) => sendRbms(path, createApiDataSchema(signedInPlayerSchema), { method: 'POST', body: input }),
        onSuccess: () => {
            removeViewerQueries(queryClient)
            return queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
        },
    })
}

/** Signs in with the id and the password of the game. Shows no toast. For a 401 the form shows `pages.auth.signInFailed`. */
export const useSignIn = () => useStartSession<SignInInput>('/fe/auth/login')

/** Creates a game account and signs in to it. Shows no toast. The form shows the failure. */
export const useSignUp = () => useStartSession<SignUpInput>('/fe/auth/register')

export const useSignOut = (onSignedOut: () => void) => {
    const t = useTranslations('pages.auth')
    const queryClient = useQueryClient()

    return useMutation({
        networkMode: 'always',
        mutationFn: () => sendRbms('/auth/sign-out', z.object({ success: z.literal(true) }), { method: 'POST' }),
        onSuccess: async () => {
            await queryClient.cancelQueries({ queryKey: SESSION_QUERY_KEY })
            queryClient.setQueryData(SESSION_QUERY_KEY, null)
            removeViewerQueries(queryClient)
            onSignedOut()
        },
        onError: () => toast.error(t('signOutFailed')),
    })
}
