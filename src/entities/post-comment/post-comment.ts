import 'server-only'
import { adminCommentListApiSchema, commentListApiSchema } from '@entities/post-comment/post-comment.schema'
import { fetchAsViewer, fetchPublicOrNull } from '@shared/api/hub-server-fetch'

type AdminCommentListQuery = { page: number; keyword?: string; postId?: number; userId?: string; isHide?: boolean }

export const createPostCommentCacheTag = (postId: number) => `comments:${postId}`

export const getCommentList = async (postId: number) => {
    const comments = await fetchPublicOrNull('/api/blog/comments', commentListApiSchema, {
        query: { postId },
        tags: [createPostCommentCacheTag(postId)],
    })

    return comments ?? []
}

export const getAdminCommentList = async ({ page, keyword, postId, userId, isHide }: AdminCommentListQuery) =>
    fetchAsViewer('/api/blog/admin/comments', adminCommentListApiSchema, { page, q: keyword?.trim(), postId, userId, isHide })
