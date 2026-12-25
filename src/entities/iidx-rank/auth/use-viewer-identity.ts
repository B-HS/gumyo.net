'use client'

import { authClient } from '@entities/auth/auth-client'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'

/**
 * Tells whose screen this is. While the session is loading or could not be read, the user that the server read stays.
 * @param initialUserId - the user that the server read for this screen
 */
export const useViewerIdentity = (initialUserId: string | null) => {
    const identityTransition = useIdentityTransition()
    const { data: session, error, isPending: isSessionPending } = authClient.useSession()
    const hasSessionError = error !== null && error.status !== HTTP_STATUS.UNAUTHORIZED
    const viewerId = isSessionPending || hasSessionError ? initialUserId : (session?.user.id ?? null)

    return { isAligned: !identityTransition.isPending && viewerId === initialUserId, viewerId, isSessionPending, hasSessionError }
}
