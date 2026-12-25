import type { Metadata } from 'next'
import { apiTokenListQueryOptions } from '@entities/gumyo/api-token/api-token.query'
import { apiTokenListQuerySchema } from '@entities/gumyo/api-token/api-token.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { ApiTokenList } from '@widgets/gumyo/api-token-list/api-token-list.client'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'API 토큰' }

export default withConsoleAccess({ section: 'admin', path: '/admin/api-tokens', permission: 'api-token:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(apiTokenListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(apiTokenListQueryOptions(query, fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <ApiTokenList query={query} canRevoke={can('api-token:delete')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
