import { type QueryClient, queryOptions } from '@tanstack/react-query'
import { type Session, sessionSchema } from '@entities/rbms/auth/auth.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { removeGameAccountQueries } from '@shared/rbms/query/remove-game-account-queries'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'

const SESSION_STALE_TIME_MS = 5 * 60 * 1000

const forgetPreviousViewer = (client: QueryClient, session: Session) => {
    const previousUser = client.getQueryData<Session>(RBMS_QUERY_KEY.AUTH.SESSION)?.user
    if (previousUser === undefined) return
    if (previousUser.id !== session?.user.id) return removeViewerQueries(client)
    if (previousUser.loginId !== session.user.loginId) removeGameAccountQueries(client)
}

/**
 * Reads who is signed in. The browser also reads it whenever its window gets the focus, so signing out in another tab shows here.
 * When the user or the game account is no longer the same, the data of the previous one is forgotten before the new session is shown.
 */
export const sessionQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AUTH.SESSION,
        queryFn: async ({ client }) => {
            const session = await request('/auth/get-session', sessionSchema)
            forgetPreviousViewer(client, session)

            return session
        },
        staleTime: SESSION_STALE_TIME_MS,
        refetchOnWindowFocus: 'always',
    })
