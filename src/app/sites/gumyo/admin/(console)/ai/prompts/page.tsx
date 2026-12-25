import type { Metadata } from 'next'
import { aiPromptListQueryOptions } from '@entities/gumyo/ai-admin/ai-admin.query'
import { aiPromptListQuerySchema } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { AiPromptList } from '@widgets/gumyo/ai-admin/ai-prompt-list.client'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'AI 프롬프트' }

export default withConsoleAccess({ section: 'admin', path: '/admin/ai/prompts', permission: 'ai:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(aiPromptListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(aiPromptListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <AiPromptList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
