import type { Metadata } from 'next'
import { dashboardQueryOptions } from '@entities/gumyo/dashboard/dashboard.query'
import { logEventListQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { AdminOverview } from '@widgets/gumyo/admin-overview/admin-overview.client'
import { RECENT_ERRORS_QUERY, RECENT_REQUESTS_QUERY, RECENT_USERS_QUERY } from '@widgets/gumyo/admin-overview/recent-query.constant'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '운영 현황' }

export default withConsoleAccess({ section: 'admin', path: '/admin', permission: 'dashboard:read' }, ({ can }) => {
    const canReadLogs = can('log:read')
    const canListUsers = can('user:list')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(dashboardQueryOptions(fetchAsViewer)),
                    canReadLogs ? queryClient.prefetchQuery(requestLogListQueryOptions(RECENT_REQUESTS_QUERY, fetchAsViewer)) : undefined,
                    canListUsers ? queryClient.prefetchQuery(userListQueryOptions(RECENT_USERS_QUERY, fetchAsViewer)) : undefined,
                    canReadLogs ? queryClient.prefetchQuery(logEventListQueryOptions(RECENT_ERRORS_QUERY, fetchAsViewer)) : undefined,
                ])
            }>
            <AdminOverview canReadLogs={canReadLogs} canListUsers={canListUsers} canOpenUsers={can('user:get')} />
        </PrefetchQueries>
    )
})
