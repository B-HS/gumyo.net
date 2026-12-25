import 'server-only'
import { and, eq, isNull } from 'drizzle-orm'
import { canAcceptComment, canAttachTrip } from '@entities/trip/community/community.role'
import { visiblePostsCondition } from '@entities/trip/community/post.repository'
import { ApiError } from '@shared/api/api-error'
import { canManageContent, isAuthor, type ContentViewer } from '@shared/lib/content-permission'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { tripBoard, tripComment, tripPost } from '@shared/trip/server/db/schema/community'
import { trip } from '@shared/trip/server/db/schema/trip'

const NOT_FOUND_MESSAGE = {
    POST: 'error.postNotFound',
    COMMENT: 'error.commentNotFound',
    TRIP: 'error.tripNotFound',
} as const satisfies Record<string, MessageKey>

const findPostWithBoard = async (postId: string) => {
    const [row] = await getDb()
        .select({ post: tripPost, board: { key: tripBoard.key, kind: tripBoard.kind } })
        .from(tripPost)
        .innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id))
        .where(and(eq(tripPost.id, postId), isNull(tripPost.deletedAt)))
        .limit(1)
    if (!row) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.POST)

    return { ...row.post, boardKey: row.board.key, boardKind: row.board.kind }
}

/** Refuses a post that is deleted or written by someone the viewer blocked, as if it did not exist. */
export const assertPostVisible = async (postId: string, viewerId: string | null) => {
    const [row] = await getDb()
        .select({ id: tripPost.id })
        .from(tripPost)
        .where(and(eq(tripPost.id, postId), visiblePostsCondition(viewerId)))
        .limit(1)
    if (!row) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.POST)
}

/** Lets only the author edit a post. An admin can delete the post of someone else, but not rewrite it. */
export const assertPostEdit = async (postId: string, viewer: ContentViewer) => {
    const post = await findPostWithBoard(postId)
    if (!isAuthor(viewer, post.authorId)) throw new ApiError('FORBIDDEN')

    return post
}

export const assertPostManage = async (postId: string, viewer: ContentViewer) => {
    const post = await findPostWithBoard(postId)
    if (!canManageContent(viewer, post.authorId)) throw new ApiError('FORBIDDEN')

    return post
}

export const assertCommentManage = async (commentId: string, viewer: ContentViewer) => {
    const [comment] = await getDb()
        .select()
        .from(tripComment)
        .where(and(eq(tripComment.id, commentId), isNull(tripComment.deletedAt)))
        .limit(1)
    if (!comment) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.COMMENT)
    if (!canManageContent(viewer, comment.authorId)) throw new ApiError('FORBIDDEN')

    return comment
}

export const assertCommentAccept = async (postId: string, commentId: string, viewer: ContentViewer) => {
    const [row] = await getDb()
        .select({
            post: { authorId: tripPost.authorId, boardKind: tripBoard.kind },
            comment: { authorId: tripComment.authorId, parentId: tripComment.parentId, isAccepted: tripComment.isAccepted },
        })
        .from(tripComment)
        .innerJoin(tripPost, eq(tripComment.postId, tripPost.id))
        .innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id))
        .where(and(eq(tripComment.id, commentId), eq(tripComment.postId, postId), isNull(tripComment.deletedAt), isNull(tripPost.deletedAt)))
        .limit(1)
    if (!row) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.COMMENT)
    if (!canAcceptComment(viewer, row.post, row.comment)) throw new ApiError('FORBIDDEN')

    return row.comment
}

export const assertTripAttachable = async (tripId: string, viewer: ContentViewer) => {
    const [row] = await getDb().select({ ownerId: trip.ownerId, isPublic: trip.isPublic }).from(trip).where(eq(trip.id, tripId)).limit(1)
    if (!row) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.TRIP)
    if (!canAttachTrip(viewer, row)) throw new ApiError('FORBIDDEN')

    return row
}
