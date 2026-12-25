import type { Metadata } from 'next'
import { metricsTokensQueryOptions } from '@entities/gumyo/metrics-token/metrics-token.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { metricsTokenListSchema } from '@widgets/gumyo/metrics-token-list/metrics-token-list-query'
import { MetricsTokenList } from '@widgets/gumyo/metrics-token-list/metrics-token-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '수집 토큰' }

export default withConsoleAccess({ section: 'admin', path: '/admin/metrics/tokens', permission: 'metrics:read' }, ({ can, searchParams }) => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(metricsTokensQueryOptions(fetchAsViewer))}>
        <MetricsTokenList
            query={parseListQuery(metricsTokenListSchema, searchParams)}
            canWrite={can('metrics:write')}
            canDelete={can('metrics:delete')}
        />
    </PrefetchQueries>
))
