import type { Metadata } from 'next'
import { apiLimitQueryOptions } from '@entities/gumyo/api-limit/api-limit.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { ApiLimitList } from '@widgets/gumyo/api-limit-list/api-limit-list.client'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'API 요청 한도' }

export default withConsoleAccess({ section: 'admin', path: '/admin/api-tokens/limits', permission: 'api-token:read' }, ({ can }) => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(apiLimitQueryOptions(fetchAsViewer))}>
        <ApiLimitList canWrite={can('api-token:write')} canListUsers={can('user:list')} canOpenUsers={can('user:get')} />
    </PrefetchQueries>
))
