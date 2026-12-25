'use client'

import { queryOptions, useQuery } from '@tanstack/react-query'
import { authClient } from '@entities/auth/auth-client'
import { parseSessionOrNull } from '@entities/auth/session.schema'
import { ApiError } from '@shared/api/api-error'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { QUERY_KEY } from '@shared/query/query-key'

const SESSION_STALE_TIME_MS = 5 * 60 * 1000
const SESSION_RETRY_COUNT = 1

export const sessionQueryOptions = () =>
    queryOptions({
        queryKey: QUERY_KEY.AUTH.SESSION,
        queryFn: async () => {
            const { data, error } = await authClient.getSession()
            if (error) throw new ApiError('INTERNAL_ERROR', error.message, { status: error.status })

            return parseSessionOrNull(data)
        },
        staleTime: SESSION_STALE_TIME_MS,
        retry: SESSION_RETRY_COUNT,
        refetchOnWindowFocus: 'always',
    })

/**
 * Reads who is looking at the page. `pending` lasts until React has hydrated and the first session request has answered or failed.
 * A failed request counts as `guest` right away, also while it is retried, and a known user stays when a later request fails.
 */
export const useViewer = () => {
    const { data: session, errorUpdateCount, failureCount } = useQuery(sessionQueryOptions())
    const isHydrated = useIsHydrated()
    const hasFailed = failureCount > 0 || errorUpdateCount > 0

    if (!isHydrated) return { status: 'pending', user: null } as const
    if (session) return { status: isAdminRole(session.user.role) ? 'admin' : 'user', user: session.user } as const
    if (session === null || hasFailed) return { status: 'guest', user: null } as const

    return { status: 'pending', user: null } as const
}
