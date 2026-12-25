import 'server-only'
import { and, asc, count, eq, isNull } from 'drizzle-orm'
import { findBlockedIdsForUser } from '@entities/trip/community/block.repository'
import { assertPostVisible } from '@entities/trip/community/community.access'
import { projectComments } from '@entities/trip/community/community.comment'
import {
    buildAcceptanceLedger,
    buildRevocationLedger,
    type AcceptedCommentRef,
    type PointLedgerEntry,
} from '@entities/trip/community/community.point'
import type { CommentCreateValues } from '@entities/trip/community/community.validate'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { ApiError } from '@shared/api/api-error'
import { POINT_ANSWER, QNA_BOARD_KIND } from '@shared/trip/constants/community'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { user } from '@shared/trip/server/db/schema/auth'
import { tripBoard, tripComment, tripPointLedger, tripPost } from '@shared/trip/server/db/schema/community'

const ERROR_MESSAGE = {
    POST_NOT_FOUND: 'error.postNotFound',
    COMMENT_NOT_FOUND: 'error.commentNotFound',
    PARENT_NOT_FOUND: 'error.parentCommentNotFound',
    ALREADY_ACCEPTED: 'error.alreadyAccepted',
} as const satisfies Record<string, MessageKey>

const lockPost = async (tx: TripTransaction, postId: string) => {
    const [post] = await tx
        .select({
            authorId: tripPost.authorId,
            boardId: tripPost.boardId,
            acceptedCommentId: tripPost.acceptedCommentId,
            deletedAt: tripPost.deletedAt,
        })
        .from(tripPost)
        .where(eq(tripPost.id, postId))
        .limit(1)
        .for('update')
    if (!post) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.POST_NOT_FOUND)

    return post
}

const lockOpenPost = async (tx: TripTransaction, postId: string) => {
    const post = await lockPost(tx, postId)
    if (post.deletedAt !== null) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.POST_NOT_FOUND)

    return post
}

const findCommentRef = async (tx: TripTransaction, commentId: string) => {
    const [comment] = await tx
        .select({ postId: tripComment.postId, authorId: tripComment.authorId })
        .from(tripComment)
        .where(eq(tripComment.id, commentId))
        .limit(1)

    return comment ?? null
}

const findAcceptedCommentRef = async (tx: TripTransaction, commentId: string | null): Promise<AcceptedCommentRef | null> => {
    const comment = commentId === null ? null : await findCommentRef(tx, commentId)

    return commentId === null || comment === null ? null : { commentId, authorId: comment.authorId }
}

const isQnaBoard = async (tx: TripTransaction, boardId: string) => {
    const [board] = await tx.select({ kind: tripBoard.kind }).from(tripBoard).where(eq(tripBoard.id, boardId)).limit(1)

    return board?.kind === QNA_BOARD_KIND
}

const syncCommentCount = async (tx: TripTransaction, postId: string) => {
    const [row] = await tx
        .select({ value: count() })
        .from(tripComment)
        .where(and(eq(tripComment.postId, postId), isNull(tripComment.deletedAt)))
        .for('update')
    await tx
        .update(tripPost)
        .set({ commentCount: row?.value ?? 0 })
        .where(eq(tripPost.id, postId))
}

const insertPoint = async (tx: TripTransaction, entry: PointLedgerEntry) => {
    await tx
        .insert(tripPointLedger)
        .values(entry)
        .onDuplicateKeyUpdate({ set: { refId: entry.refId } })
}

const deleteRevocation = async (tx: TripTransaction, { commentId, authorId }: AcceptedCommentRef) => {
    await tx
        .delete(tripPointLedger)
        .where(and(eq(tripPointLedger.userId, authorId), eq(tripPointLedger.reason, 'revoked'), eq(tripPointLedger.refId, commentId)))
}

/** Lists the comments of a post that the viewer may read. Fails like a missing post when the post is deleted or its author is blocked. */
export const findComments = async (postId: string, viewerId: string | null = null) => {
    await assertPostVisible(postId, viewerId)

    const [rows, blockedIds] = await Promise.all([
        getDb()
            .select({
                id: tripComment.id,
                postId: tripComment.postId,
                parentId: tripComment.parentId,
                body: tripComment.body,
                isAccepted: tripComment.isAccepted,
                deletedAt: tripComment.deletedAt,
                createdAt: tripComment.createdAt,
                author: { id: user.id, name: user.name, username: user.username, image: user.image },
            })
            .from(tripComment)
            .innerJoin(user, eq(tripComment.authorId, user.id))
            .where(eq(tripComment.postId, postId))
            .orderBy(asc(tripComment.createdAt)),
        viewerId === null ? [] : findBlockedIdsForUser(viewerId),
    ])

    return projectComments(rows, new Set(blockedIds))
}

/** Adds a comment, or a reply to a top-level comment. A reply to a reply is refused, because the screen has only two levels. */
export const createComment = async (postId: string, authorId: string, { parentId, body }: CommentCreateValues) => {
    await assertPostVisible(postId, authorId)

    const id = crypto.randomUUID()
    await getDb().transaction(async (tx) => {
        const post = await lockOpenPost(tx, postId)
        if (parentId !== null) {
            const [parent] = await tx
                .select({ id: tripComment.id })
                .from(tripComment)
                .where(and(eq(tripComment.id, parentId), eq(tripComment.postId, postId), isNull(tripComment.parentId), isNull(tripComment.deletedAt)))
                .limit(1)
            if (!parent) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.PARENT_NOT_FOUND)
        }

        await tx.insert(tripComment).values({ id, postId, authorId, parentId, body })
        await syncCommentCount(tx, postId)

        const isAnswer = post.authorId !== authorId && parentId === null && (await isQnaBoard(tx, post.boardId))
        if (isAnswer) await insertPoint(tx, { userId: authorId, delta: POINT_ANSWER, reason: 'answer', refId: postId })
    })

    return { id }
}

export const acceptComment = async (postId: string, commentId: string) => {
    await getDb().transaction(async (tx) => {
        const post = await lockOpenPost(tx, postId)
        if (post.acceptedCommentId === commentId) return

        const [target] = await tx
            .select({ authorId: tripComment.authorId, isAccepted: tripComment.isAccepted })
            .from(tripComment)
            .where(and(eq(tripComment.id, commentId), eq(tripComment.postId, postId), isNull(tripComment.deletedAt)))
            .limit(1)
        if (!target) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.COMMENT_NOT_FOUND)
        if (target.isAccepted) throw new ApiError('VALIDATION_ERROR', ERROR_MESSAGE.ALREADY_ACCEPTED)

        const previousAccepted = await findAcceptedCommentRef(tx, post.acceptedCommentId)
        const nextAccepted = { commentId, authorId: target.authorId }
        await deleteRevocation(tx, nextAccepted)
        for (const entry of buildAcceptanceLedger({ previousAccepted, nextAccepted })) await insertPoint(tx, entry)

        if (previousAccepted !== null) await tx.update(tripComment).set({ isAccepted: false }).where(eq(tripComment.id, previousAccepted.commentId))
        await tx.update(tripComment).set({ isAccepted: true }).where(eq(tripComment.id, commentId))
        await tx.update(tripPost).set({ acceptedCommentId: commentId }).where(eq(tripPost.id, postId))
    })

    return { id: commentId }
}

/**
 * Soft-deletes a comment, takes back its acceptance and points, and counts the comments of the post again.
 * A comment that is already deleted keeps its first deletion time.
 * @returns the post and whether this call deleted the comment, or `null` when there is no such comment
 */
export const removeComment = async (tx: TripTransaction, commentId: string, deletedAt = new Date()) => {
    const comment = await findCommentRef(tx, commentId)
    if (comment === null) return null

    const { postId, authorId } = comment
    const post = await lockPost(tx, postId)
    const [result] = await tx
        .update(tripComment)
        .set({ deletedAt, isAccepted: false })
        .where(and(eq(tripComment.id, commentId), isNull(tripComment.deletedAt)))
    if (post.acceptedCommentId === commentId) {
        for (const entry of buildRevocationLedger({ commentId, authorId })) await insertPoint(tx, entry)
        await tx.update(tripPost).set({ acceptedCommentId: null }).where(eq(tripPost.id, postId))
    }
    await syncCommentCount(tx, postId)

    return { postId, isRemoved: result.affectedRows > 0 }
}

/**
 * Brings back a comment that was deleted at exactly the given time and counts the comments of the post again. The acceptance does not come back.
 * @returns the post of the comment, or `null` when there is no such comment
 */
export const restoreRemovedComment = async (tx: TripTransaction, commentId: string, deletedAt: Date) => {
    const comment = await findCommentRef(tx, commentId)
    if (comment === null) return null

    await lockPost(tx, comment.postId)
    await tx
        .update(tripComment)
        .set({ deletedAt: null })
        .where(and(eq(tripComment.id, commentId), eq(tripComment.deletedAt, deletedAt)))
    await syncCommentCount(tx, comment.postId)

    return { postId: comment.postId }
}

export const deleteComment = async (commentId: string) => {
    const removed = await getDb().transaction((tx) => removeComment(tx, commentId))
    if (!removed?.isRemoved) throw new ApiError('NOT_FOUND', ERROR_MESSAGE.COMMENT_NOT_FOUND)

    return { id: commentId, postId: removed.postId }
}
