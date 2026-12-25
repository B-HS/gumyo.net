import type { Metadata } from 'next'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { requestLogListSchema } from '@widgets/gumyo/request-log-list/request-log-list-query'
import { RequestLogList } from '@widgets/gumyo/request-log-list/request-log-list.client'

export const metadata: Metadata = { title: 'API 요청 기록' }

export default withConsoleAccess({ section: 'admin', path: '/admin/logs/requests', permission: 'log:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(requestLogListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(requestLogListQueryOptions(query, fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <RequestLogList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
