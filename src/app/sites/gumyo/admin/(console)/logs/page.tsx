import type { Metadata } from 'next'
import { logEventListQueryOptions, logStatsQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { createServiceStatsQuery, logEventListSchema, toLogEventListQuery } from '@widgets/gumyo/log-event-list/log-event-list-query'
import { LogEventList } from '@widgets/gumyo/log-event-list/log-event-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '로그 이벤트' }

export default withConsoleAccess({ section: 'admin', path: '/admin/logs', permission: 'log:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(logEventListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(logEventListQueryOptions(toLogEventListQuery(query), fetchAsViewer)),
                    queryClient.prefetchQuery(logStatsQueryOptions(createServiceStatsQuery(), fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <LogEventList query={query} canWrite={can('log:write')} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
