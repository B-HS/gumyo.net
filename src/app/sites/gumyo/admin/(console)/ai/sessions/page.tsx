import type { Metadata } from 'next'
import { aiSessionListQueryOptions } from '@entities/gumyo/ai-admin/ai-admin.query'
import { aiSessionListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { AiSessionList } from '@widgets/gumyo/ai-admin/ai-session-list.client'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'AI 대화' }

export default withConsoleAccess({ section: 'admin', path: '/admin/ai/sessions', permission: 'ai:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(aiSessionListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(aiSessionListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <AiSessionList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
