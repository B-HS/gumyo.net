'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { type FC, useEffect, useRef, useTransition } from 'react'
import { authClient } from '@entities/auth/auth-client'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { VIEWER_CHANGED_ERROR_CODE } from '@shared/iidx-rank/constants/viewer'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

type ViewerIdentitySyncProps = { initialUserId: string | null | undefined }

const [CATALOG_SCOPE] = IIDX_QUERY_KEY.CATALOG.ALL

/**
 * Drops the data of the previous user and reloads the screen when another account signs in or the user signs out, also in another tab.
 * @param props - `initialUserId` is `undefined` when the server could not read the session
 */
export const ViewerIdentitySync: FC<ViewerIdentitySyncProps> = ({ initialUserId }) => {
    const previousUserIdRef = useRef(initialUserId ?? null)
    const hasRefreshedAfterErrorRef = useRef(false)

    const [isRefreshing, startRefresh] = useTransition()

    const queryClient = useQueryClient()
    const router = useRouter()
    const identityTransition = useIdentityTransition()
    const { data: session, error, isPending: isSessionPending, refetch } = authClient.useSession()

    const userId = session?.user.id ?? null
    const hasSessionError = error !== null && error.status !== HTTP_STATUS.UNAUTHORIZED

    useEffect(() => {
        const forgetPreviousUser = (nextUserId: string | null) => {
            previousUserIdRef.current = nextUserId
            queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== CATALOG_SCOPE })
            queryClient.getMutationCache().clear()
        }

        if (!identityTransition.isPending) hasRefreshedAfterErrorRef.current = false
        if (isSessionPending) return

        if (hasSessionError) {
            if (!identityTransition.isPending || isRefreshing) return

            if (!hasRefreshedAfterErrorRef.current) {
                hasRefreshedAfterErrorRef.current = true
                startRefresh(() => router.refresh())
                return
            }

            if (initialUserId === identityTransition.previousUserId) return
            forgetPreviousUser(initialUserId ?? null)
            identityTransition.end()
            return
        }

        if (previousUserIdRef.current !== userId) {
            forgetPreviousUser(userId)
            router.refresh()
        }

        const isServerAligned = initialUserId === undefined || initialUserId === userId
        if (identityTransition.isPending && userId !== identityTransition.previousUserId && isServerAligned) identityTransition.end()
    }, [hasSessionError, identityTransition, initialUserId, isRefreshing, isSessionPending, queryClient, router, userId])

    useEffect(
        () =>
            queryClient.getMutationCache().subscribe((event) => {
                if (event.type !== 'updated' || event.action.type !== 'error') return
                if (getApiErrorCode(event.action.error) === VIEWER_CHANGED_ERROR_CODE) void refetch()
            }),
        [queryClient, refetch],
    )

    return null
}
