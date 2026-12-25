import type { AdminMessageRecord } from '@entities/blog-message/blog-message.schema'

const UNKNOWN_AUTHOR = '알 수 없는 사용자'

/** Name of the writer. The hub sends an empty name for a user who is gone, and an email only to those who may see it. */
export const getMessageAuthor = ({ userName, userEmail }: Pick<AdminMessageRecord, 'userName'> & Partial<Pick<AdminMessageRecord, 'userEmail'>>) =>
    [userName, userEmail].find((name) => name?.trim()) ?? UNKNOWN_AUTHOR
