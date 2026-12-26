import type { CommentView } from '@entities/trip/community/community.type'

/** Puts the replies under their top-level comment and keeps the given order. A reply whose top-level comment is not in the list is left out. */
export const createCommentThreads = (comments: CommentView[]) => {
    const repliesByParentId = Map.groupBy(comments, ({ parentId }) => parentId)

    return (repliesByParentId.get(null) ?? []).map((comment) => ({ ...comment, replies: repliesByParentId.get(comment.id) ?? [] }))
}
