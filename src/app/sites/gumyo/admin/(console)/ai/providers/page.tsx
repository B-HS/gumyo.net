import type { Metadata } from 'next'
import { aiConnectionListQueryOptions } from '@entities/gumyo/ai-admin/ai-admin.query'
import { aiConnectionListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { AiConnectionList } from '@widgets/gumyo/ai-admin/ai-connection-list.client'
import { REAUTH_COUNT_QUERY } from '@widgets/gumyo/ai-admin/reauth-count-query.constant'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'AI 연결' }

export default withConsoleAccess({ section: 'admin', path: '/admin/ai/providers', permission: 'ai:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(aiConnectionListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(aiConnectionListQueryOptions(query, fetchAsViewer)),
                    queryClient.prefetchQuery(aiConnectionListQueryOptions(REAUTH_COUNT_QUERY, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <AiConnectionList
                query={query}
                canWrite={can('ai:write')}
                canDelete={can('ai:delete')}
                canListUsers={can('user:list')}
                canOpenUsers={canOpenUsers}
            />
        </PrefetchQueries>
    )
})
