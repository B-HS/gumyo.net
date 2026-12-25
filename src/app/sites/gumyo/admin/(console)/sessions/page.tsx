import type { Metadata } from 'next'
import { userSessionListQueryOptions } from '@entities/gumyo/user-session/user-session.query'
import { userSessionListQuerySchema } from '@entities/gumyo/user-session/user-session.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { SessionList } from '@widgets/gumyo/session-list/session-list.client'

export const metadata: Metadata = { title: '세션' }

export default withConsoleAccess({ section: 'admin', path: '/admin/sessions', permission: 'session:list' }, ({ viewer, can, searchParams }) => {
    const { state, ...conditions } = parseListQuery(userSessionListQuerySchema, searchParams)
    const query = { ...conditions, state: state === 'active' ? undefined : state }
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(userSessionListQueryOptions(query, fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <SessionList query={query} viewerId={viewer.user.id} canRevoke={can('session:revoke')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
