import type { Metadata } from 'next'
import { metricsLogListQueryOptions } from '@entities/gumyo/metrics-log/metrics-log.query'
import { metricsDevicesQueryOptions } from '@entities/gumyo/metrics-token/metrics-token.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { metricsLogListSchema } from '@widgets/gumyo/metrics-log-list/metrics-log-list-query'
import { MetricsLogList } from '@widgets/gumyo/metrics-log-list/metrics-log-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '수집 기록' }

export default withConsoleAccess({ section: 'admin', path: '/admin/metrics/logs', permission: 'metrics:read' }, ({ searchParams }) => {
    const query = parseListQuery(metricsLogListSchema, searchParams)

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(metricsDevicesQueryOptions(fetchAsViewer)),
                    queryClient.prefetchQuery(metricsLogListQueryOptions(query, fetchAsViewer)),
                ])
            }>
            <MetricsLogList query={query} />
        </PrefetchQueries>
    )
})
