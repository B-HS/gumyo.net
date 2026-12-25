import type { Metadata } from 'next'
import { messageFollowListQueryOptions } from '@entities/gumyo/message-follow/message-follow.query'
import { messageFollowListQuerySchema } from '@entities/gumyo/message-follow/message-follow.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { FollowList } from '@widgets/gumyo/follow-list/follow-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '팔로우' }

export default withConsoleAccess({ section: 'admin', path: '/admin/messages/follows', permission: 'message:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(messageFollowListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(messageFollowListQueryOptions(query, fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <FollowList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
