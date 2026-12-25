import type { AdminMessageRecord } from '@entities/blog-message/blog-message.schema'
import type { NeighborNavProps } from '@features/gumyo/neighbor-nav/neighbor-nav'
import type { Paginated } from '@shared/api/api-envelope'
import { getPageOffset } from '@shared/lib/pagination'
import { createMessageHref, type MessageListAddress } from '@widgets/gumyo/message-workspace/message-list-query'

export type MessageNeighbors = Pick<NeighborNavProps, 'previous' | 'next' | 'position'>

type MessageNeighborsOptions = {
    messageId: string
    query: MessageListAddress
    /** Page of the list that `query` names. */
    list: Paginated<AdminMessageRecord>
    readPage: (page: number) => Promise<Paginated<AdminMessageRecord>>
}

/** Finds the messages around the open one. A neighbor on another page is read with one more request, and its address names that page. */
export const readMessageNeighbors = async ({ messageId, query, list, readPage }: MessageNeighborsOptions): Promise<MessageNeighbors> => {
    const { data: messages, pagination } = list
    const { page, limit, total, totalPages } = pagination
    const index = messages.findIndex(({ id }) => id === messageId)
    if (index === -1) return { previous: null, next: null, position: null }

    const readOutside = async (outsidePage: number) =>
        (await readPage(outsidePage)).data.filter(({ id }) => messages.every((message) => message.id !== id))
    const createHref = (message: AdminMessageRecord | undefined, messagePage: number) =>
        message ? createMessageHref(message.id, { ...query, page: messagePage }) : null

    const isFirst = index === 0
    const isLast = index === messages.length - 1
    const [before, after] = await Promise.all([
        isFirst && page > 1 ? readOutside(page - 1) : [],
        isLast && page < totalPages ? readOutside(page + 1) : [],
    ])

    return {
        previous: isFirst ? createHref(before.at(-1), page - 1) : createHref(messages[index - 1], page),
        next: isLast ? createHref(after[0], page + 1) : createHref(messages[index + 1], page),
        position: { index: getPageOffset(page, limit) + index + 1, total },
    }
}
