import 'server-only'
import { BLOG_MESSAGE_CACHE_TAG, getMessagePagePath, MESSAGE_PAGE_SIZE, MESSAGE_TIMELINE_PATH } from '@entities/blog-message/blog-message.constant'
import {
    adminMessageDetailApiSchema,
    adminMessageListApiSchema,
    messageIdSchema,
    messagePageApiSchema,
    messageTimelineApiSchema,
    type MessageTimelineQuery,
} from '@entities/blog-message/blog-message.schema'
import { fetchAsViewer, fetchAsViewerOrNull, fetchPublic } from '@shared/api/hub-server-fetch'

type AdminMessageListQuery = {
    page: number
    keyword?: string
    userId?: string
    deleted?: 'exclude' | 'include' | 'only'
    kind?: 'post' | 'reply' | 'retweet'
}

const ADMIN_MESSAGE_LIST_PATH = '/api/blog/admin/messages'

export const getMessagePage = async (userId: string, page: number) =>
    fetchPublic(getMessagePagePath(userId), messagePageApiSchema, {
        query: { page, size: MESSAGE_PAGE_SIZE },
        tags: [BLOG_MESSAGE_CACHE_TAG],
    })

/** Lists the messages of every author, newest first. Pass `nextCursor` of the last part to continue. */
export const getMessageTimeline = async ({ cursor, limit = MESSAGE_PAGE_SIZE }: MessageTimelineQuery = {}) =>
    fetchPublic(MESSAGE_TIMELINE_PATH, messageTimelineApiSchema, { query: { cursor, limit }, tags: [BLOG_MESSAGE_CACHE_TAG] })

export const getAdminMessageList = async ({ page, keyword, userId, deleted, kind }: AdminMessageListQuery) =>
    fetchAsViewer(ADMIN_MESSAGE_LIST_PATH, adminMessageListApiSchema, { page, q: keyword?.trim(), userId, deleted, kind })

/** Reads one message, deleted ones included. An unknown or malformed id gives `null`. */
export const getAdminMessage = async (messageId: string) => {
    const { data: id } = messageIdSchema.safeParse(messageId)
    return id === undefined ? null : fetchAsViewerOrNull(`${ADMIN_MESSAGE_LIST_PATH}/${id}`, adminMessageDetailApiSchema)
}
