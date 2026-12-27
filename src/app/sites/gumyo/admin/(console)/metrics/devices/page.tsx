import type { Metadata } from 'next'
import { metricsDevicesQueryOptions } from '@entities/gumyo/metrics-token/metrics-token.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { MetricsDeviceList } from '@widgets/gumyo/metrics-device-list/metrics-device-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '수집 기기' }

export default withConsoleAccess({ section: 'admin', path: '/admin/metrics/devices', permission: 'metrics:read' }, () => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(metricsDevicesQueryOptions(fetchAsViewer))}>
        <MetricsDeviceList />
    </PrefetchQueries>
))
