import type { Comment, CommentView, PostAuthor } from '@entities/trip/community/community.type'

export type CommentProjectionRow = Pick<Comment, 'id' | 'postId' | 'parentId' | 'body' | 'isAccepted' | 'deletedAt' | 'createdAt'> & {
    author: PostAuthor
}

const compareOldestFirst = (left: CommentProjectionRow, right: CommentProjectionRow) => left.createdAt.getTime() - right.createdAt.getTime()

const compareNewestFirst = (left: CommentProjectionRow, right: CommentProjectionRow) => compareOldestFirst(right, left)

const getAncestorIds = (parentId: string | null, rowsById: ReadonlyMap<string, CommentProjectionRow>): string[] =>
    parentId === null ? [] : [parentId, ...getAncestorIds(rowsById.get(parentId)?.parentId ?? null, rowsById)]

/**
 * Projects the stored comments of one post, soft-deleted ones included, into the comments a viewer sees.
 * Top-level comments come first, newest first, then the replies, oldest first. A reply to a reply gets the top-level comment as its parent.
 * Comments of blocked users are left out. A deleted comment stays without its body only while a reply below it is still visible.
 */
export const projectComments = (rows: CommentProjectionRow[], blockedIds: ReadonlySet<string>): CommentView[] => {
    const rowsById = new Map(rows.map((row) => [row.id, row]))
    const visibleRows = rows.filter(({ author }) => !blockedIds.has(author.id))
    const answeredIds = new Set(
        visibleRows.filter(({ deletedAt }) => deletedAt === null).flatMap(({ parentId }) => getAncestorIds(parentId, rowsById)),
    )
    const shownRows = visibleRows.filter(({ id, deletedAt }) => deletedAt === null || answeredIds.has(id))
    const topLevelRows = shownRows.filter(({ parentId }) => parentId === null).toSorted(compareNewestFirst)
    const replyRows = shownRows.filter(({ parentId }) => parentId !== null).toSorted(compareOldestFirst)

    return [...topLevelRows, ...replyRows].map(({ id, postId, parentId, author, body, isAccepted, deletedAt, createdAt }) => {
        const isDeleted = deletedAt !== null

        return {
            id,
            postId,
            parentId: getAncestorIds(parentId, rowsById).at(-1) ?? null,
            author,
            body: isDeleted ? null : body,
            isAccepted: !isDeleted && isAccepted,
            isDeleted,
            createdAt: createdAt.toISOString(),
        }
    })
}

/** Puts the replies under their top-level comment and keeps the given order. A reply whose top-level comment is not in the list is left out. */
export const createCommentThreads = (comments: CommentView[]) => {
    const repliesByParentId = Map.groupBy(comments, ({ parentId }) => parentId)

    return (repliesByParentId.get(null) ?? []).map((comment) => ({ ...comment, replies: repliesByParentId.get(comment.id) ?? [] }))
}
