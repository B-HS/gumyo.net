'use client'

import { useMutation } from '@tanstack/react-query'
import { authClient } from '@entities/auth/auth-client'
import { ApiError, toNetworkError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { usePageRestore } from '@shared/hooks/use-page-restore'
import { toSameOriginUrl } from '@shared/lib/login-path'

type LinkGoogleOptions = {
    getCallbackPath: () => string
    getErrorPath: () => string
    onError: (error: Error) => void
}

const toLinkError = ({ code, message, status }: { code?: string; message?: string; status: number }) =>
    new ApiError(status === HTTP_STATUS.TOO_MANY_REQUESTS ? 'RATE_LIMITED' : (code ?? 'INTERNAL_ERROR'), message, { status })

/**
 * Adds a Google account to the signed-in user. The hub accepts only the Google account whose address equals `email`, the address of that user.
 * `isLinking` stays set while the browser leaves for Google and is cleared when the visitor comes back with the back button.
 * @param options - paths are read when `linkGoogle` is called. The hub returns to the error path with `error` when Google or the hub refuses. `onError` gets an `ApiError` for a request that never left the page
 */
export const useLinkGoogle = ({ getCallbackPath, getErrorPath, onError }: LinkGoogleOptions) => {
    const { isPending, isSuccess, mutate, reset } = useMutation({
        networkMode: 'always',
        mutationFn: async (email: string) => {
            const { error } = await authClient
                .linkSocial({
                    provider: 'google',
                    loginHint: email,
                    callbackURL: toSameOriginUrl(getCallbackPath()),
                    errorCallbackURL: toSameOriginUrl(getErrorPath()),
                })
                .catch((failure: unknown) => {
                    throw toNetworkError(failure)
                })
            if (error) throw toLinkError(error)
        },
        onError,
    })

    usePageRestore(reset)

    return { isLinking: isPending || isSuccess, linkGoogle: mutate }
}
