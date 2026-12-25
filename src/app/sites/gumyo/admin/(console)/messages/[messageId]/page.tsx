import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAdminMessage, getAdminMessageList } from '@entities/blog-message/blog-message'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { clampPage } from '@shared/lib/pagination'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { MessageDetail } from '@widgets/gumyo/message-workspace/message-detail.client'
import { createMessageHref, createMessageListHref, messageListSchema, toMessageListQuery } from '@widgets/gumyo/message-workspace/message-list-query'
import { MessageMissing } from '@widgets/gumyo/message-workspace/message-missing'
import { MessageWorkspace } from '@widgets/gumyo/message-workspace/message-workspace'
import { readMessageNeighbors } from '@widgets/gumyo/message-workspace/read-message-neighbors'
import { toAttachmentImages } from '@widgets/gumyo/message-workspace/to-attachment-images'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메시지' }

export default withConsoleAccess<{ messageId: string }>(
    { section: 'admin', path: '/admin/messages/[messageId]', permission: 'message:read' },
    async ({ can, params: { messageId }, searchParams }) => {
        const query = parseListQuery(messageListSchema, searchParams)
        const permissions = { canDelete: can('message:delete'), canRestore: can('message:write'), canOpenUsers: can('user:get') }
        const readPage = (page: number) => getAdminMessageList(toMessageListQuery({ ...query, page }))
        const [list, message] = await Promise.all([readPage(query.page), getAdminMessage(messageId)])

        const page = clampPage(query.page, list.pagination.totalPages)
        if (message !== null && page !== query.page) redirect(createMessageHref(message.id, { ...query, page }))

        const neighbors = message === null ? null : await readMessageNeighbors({ messageId: message.id, query, list, readPage })

        return (
            <PrefetchQueries
                load={async (queryClient) => {
                    if (query.userId && permissions.canOpenUsers) await queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer))
                }}>
                <MessageWorkspace
                    query={query}
                    list={list}
                    selectedId={message?.id}
                    canListUsers={can('user:list')}
                    {...permissions}
                    detail={
                        message !== null && neighbors !== null ? (
                            <MessageDetail
                                message={message}
                                images={toAttachmentImages(message.images)}
                                query={query}
                                neighbors={neighbors}
                                {...permissions}
                            />
                        ) : (
                            <MessageMissing listHref={createMessageListHref(query)} />
                        )
                    }
                />
            </PrefetchQueries>
        )
    },
)
