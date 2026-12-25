import 'server-only'
import { and, count, eq, isNull } from 'drizzle-orm'
import { assertPostVisible } from '@entities/trip/community/community.access'
import type { PostLikeState } from '@entities/trip/community/community.type'
import { visiblePostsCondition } from '@entities/trip/community/post.repository'
import { ApiError } from '@shared/api/api-error'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { tripPost, tripPostLike } from '@shared/trip/server/db/schema/community'

const POST_NOT_FOUND = 'error.postNotFound' satisfies MessageKey

/** Reads the like count of a post the viewer may read, and whether the viewer likes it. */
export const findPostLikeState = async (postId: string, viewerId: string | null): Promise<PostLikeState> => {
    const [post] = await getDb()
        .select({ likeCount: tripPost.likeCount })
        .from(tripPost)
        .where(and(eq(tripPost.id, postId), visiblePostsCondition(viewerId)))
        .limit(1)
    if (!post) throw new ApiError('NOT_FOUND', POST_NOT_FOUND)
    if (viewerId === null) return { count: post.likeCount, liked: false }

    const [like] = await getDb()
        .select({ userId: tripPostLike.userId })
        .from(tripPostLike)
        .where(and(eq(tripPostLike.postId, postId), eq(tripPostLike.userId, viewerId)))
        .limit(1)

    return { count: post.likeCount, liked: like !== undefined }
}

export const setPostLike = async (postId: string, userId: string, liked: boolean): Promise<PostLikeState> => {
    await assertPostVisible(postId, userId)

    const likeCount = await getDb().transaction(async (tx) => {
        const [post] = await tx
            .select({ id: tripPost.id })
            .from(tripPost)
            .where(and(eq(tripPost.id, postId), isNull(tripPost.deletedAt)))
            .limit(1)
            .for('update')
        if (!post) throw new ApiError('NOT_FOUND', POST_NOT_FOUND)

        if (liked) await tx.insert(tripPostLike).values({ postId, userId }).onDuplicateKeyUpdate({ set: { postId } })
        else await tx.delete(tripPostLike).where(and(eq(tripPostLike.postId, postId), eq(tripPostLike.userId, userId)))

        const [row] = await tx.select({ value: count() }).from(tripPostLike).where(eq(tripPostLike.postId, postId))
        const value = row?.value ?? 0
        await tx.update(tripPost).set({ likeCount: value }).where(eq(tripPost.id, postId))

        return value
    })

    return { count: likeCount, liked }
}
