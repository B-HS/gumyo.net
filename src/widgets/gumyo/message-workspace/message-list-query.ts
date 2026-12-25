import { z } from 'zod'
import { createEnumParam, createListHref, createListSearch, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const MESSAGE_LIST_PATH = '/admin/messages'

/** Conditions in the address of the list and of a chosen message. Without `deleted` the list leaves deleted messages out. */
export const messageListSchema = z.object({
    q: textParam,
    deleted: createEnumParam(['include', 'only']),
    kind: createEnumParam(['post', 'reply', 'retweet']),
    userId: textParam,
    page: pageParam,
})

export type MessageListAddress = z.output<typeof messageListSchema>

/** Turns the address into the argument of `getAdminMessageList`. */
export const toMessageListQuery = ({ q, ...query }: MessageListAddress) => ({ ...query, keyword: q })

/** Address of a message that keeps the conditions and the page, so that the list stays the same next to it. */
export const createMessageHref = (messageId: string, query: MessageListAddress) =>
    `${MESSAGE_LIST_PATH}/${encodeURIComponent(messageId)}${createListSearch(query)}`

/** Address of the list with the conditions and the page of `query`. */
export const createMessageListHref = (query: MessageListAddress) => createListHref(MESSAGE_LIST_PATH, query, { page: query.page })
