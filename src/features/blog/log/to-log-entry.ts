import type { MessageRecord } from '@entities/blog-message/blog-message.schema'
import type { LogEntry } from '@features/blog/log/log-entry.type'
import { toLogEntryImage } from '@features/blog/log/to-log-entry-image'
import { LOG_AVATAR_SRC } from '@shared/blog/constants/owner'
import { OWNER_USER_ID } from '@shared/blog/constants/site'

/** The owner of the blog has a picture for logs. Every other writer keeps the picture of the account. */
export const getLogAvatarUrl = ({ id, image }: { id: string; image?: string | null }) => (id === OWNER_USER_ID ? LOG_AVATAR_SRC : (image ?? null))

export const toLogEntry = ({ id, user, createdAt, body, images }: MessageRecord): LogEntry => ({
    id,
    authorName: user.name,
    avatarUrl: getLogAvatarUrl(user),
    createdAt,
    body,
    images: images.map(toLogEntryImage),
})
