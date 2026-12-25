'use client'

import { type CommentsSeen, CommentsSeenSchema, parseCommentsSeen } from '@entities/iidx-rank/dashboard/comments-seen.dto'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX } from '@shared/iidx-rank/constants/site'

const getStorageKey = (userId: string) => DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX + userId

export const useCommentsSeen = (userId: string) => parseCommentsSeen(useStoredValue(getStorageKey(userId)))

export const saveCommentsSeen = (userId: string, seen: CommentsSeen) => {
    writeStoredValue(getStorageKey(userId), JSON.stringify(CommentsSeenSchema.parse(seen)))
}
