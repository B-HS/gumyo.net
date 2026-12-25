import type { Metadata } from 'next'
import { getAdminMessageList } from '@entities/blog-message/blog-message'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { messageListSchema, toMessageListQuery } from '@widgets/gumyo/message-workspace/message-list-query'
import { MessageWorkspace } from '@widgets/gumyo/message-workspace/message-workspace'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메시지' }

export default withConsoleAccess({ section: 'admin', path: '/admin/messages', permission: 'message:read' }, async ({ can, searchParams }) => {
    const query = parseListQuery(messageListSchema, searchParams)
    const canOpenUsers = can('user:get')
    const list = await getAdminMessageList(toMessageListQuery(query))

    return (
        <PrefetchQueries
            load={async (queryClient) => {
                if (query.userId && canOpenUsers) await queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer))
            }}>
            <MessageWorkspace
                query={query}
                list={list}
                canDelete={can('message:delete')}
                canRestore={can('message:write')}
                canListUsers={can('user:list')}
                canOpenUsers={canOpenUsers}
            />
        </PrefetchQueries>
    )
})
