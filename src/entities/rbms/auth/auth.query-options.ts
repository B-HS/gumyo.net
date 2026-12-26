import { queryOptions } from '@tanstack/react-query'
import { type Session, sessionSchema } from '@entities/rbms/auth/auth.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'

const SESSION_STALE_TIME_MS = 5 * 60 * 1000

/**
 * Reads who is signed in. The browser also reads it whenever its window gets the focus, so signing out in another tab shows here.
 * When the user is no longer the same, the data of the previous one is forgotten before the new session is shown.
 */
export const sessionQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AUTH.SESSION,
        queryFn: async ({ client }) => {
            const session = await request('/auth/get-session', sessionSchema)
            const previousUser = client.getQueryData<Session>(RBMS_QUERY_KEY.AUTH.SESSION)?.user
            if (previousUser !== undefined && previousUser.id !== session?.user.id) removeViewerQueries(client)

            return session
        },
        staleTime: SESSION_STALE_TIME_MS,
        refetchOnWindowFocus: 'always',
    })
