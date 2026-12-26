'use client'

import { useEffect, useState } from 'react'
import type { authClient } from '@entities/auth/auth-client'
import type { AuthFailure } from '@entities/auth/auth-error'
import type { ApiErrorDetails } from '@shared/api/api-error'
import { readRetryAfter } from '@shared/api/parse-api-response'
import type { SocialProvider } from '@shared/constants/auth'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { toSameOriginUrl } from '@shared/lib/login-path'

type SocialSignInOptions = {
    client: Pick<typeof authClient, 'signIn'>
    getCallbackPath: () => string
    getErrorPath: () => string
}

const UNREADABLE_ANSWER = { kind: 'response', code: 'INVALID_RESPONSE', status: HTTP_STATUS.INTERNAL_SERVER_ERROR } as const satisfies AuthFailure

/**
 * Starts a social sign-in. `pendingProvider` stays set while the browser leaves for the provider and is cleared when the visitor comes back with the back button.
 * An answer without the address of the provider counts as a failure.
 * @param options - both paths are read when `signIn` is called and sent as absolute URLs of the current origin
 */
export const useSocialSignIn = ({ client, getCallbackPath, getErrorPath }: SocialSignInOptions) => {
    const [pendingProvider, setPendingProvider] = useState<SocialProvider | null>(null)
    const [failure, setFailure] = useState<AuthFailure | null>(null)

    const signIn = async (provider: SocialProvider) => {
        setFailure(null)
        setPendingProvider(provider)

        try {
            let details: ApiErrorDetails | undefined
            const { data, error } = await client.signIn.social(
                {
                    provider,
                    callbackURL: toSameOriginUrl(getCallbackPath()),
                    errorCallbackURL: toSameOriginUrl(getErrorPath()),
                },
                {
                    onError: ({ response }) => {
                        details = readRetryAfter(response)
                    },
                },
            )
            if (!error && data?.url) return

            setFailure(error ? { kind: 'response', code: error.code, status: error.status, details } : UNREADABLE_ANSWER)
        } catch {
            setFailure({ kind: 'network' })
        }

        setPendingProvider(null)
    }

    useEffect(() => {
        const handlePageShow = ({ persisted }: PageTransitionEvent) => {
            if (persisted) setPendingProvider(null)
        }

        window.addEventListener('pageshow', handlePageShow)
        return () => window.removeEventListener('pageshow', handlePageShow)
    }, [])

    return { pendingProvider, failure, signIn }
}
