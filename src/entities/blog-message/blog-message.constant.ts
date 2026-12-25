import { createPathIdSchema } from '@shared/api/api-envelope'

const USER_ID_MAX_LENGTH = 255

const userIdSchema = createPathIdSchema(USER_ID_MAX_LENGTH)

export const BLOG_MESSAGE_CACHE_TAG = 'logs'

export const MESSAGE_PAGE_SIZE = 10

export const MESSAGE_TIMELINE_PATH = '/api/blog/messages'

export const getMessagePagePath = (userId: string) => `/api/blog/messages/user/${encodeURIComponent(userIdSchema.parse(userId))}`
