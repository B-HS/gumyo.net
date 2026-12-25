import 'server-only'
import { postDetailApiSchema, postFeedApiSchema, postListApiSchema, type PostListQuery } from '@entities/post/post.schema'
import { fetchPublic, fetchPublicOrNull } from '@shared/api/hub-server-fetch'

type PublicPostListQuery = Omit<PostListQuery, 'status' | 'isPublished' | 'isHide'>

export const POST_CACHE_TAG = { LIST: 'posts', DETAIL: (postId: number) => `post:${postId}` } as const

/**
 * Lists public posts. A keyword search is never cached and carries the visitor address, because the hub limits searches per visitor.
 * It throws an `ApiError` with status 429 when the visitor searched too often.
 */
export const getPostList = async ({ page, limit, keyword, categoryId, tagId, tagIds, tagMatch, isNotice }: PublicPostListQuery = {}) => {
    const trimmedKeyword = keyword?.trim()

    return fetchPublic('/api/blog/posts', postListApiSchema, {
        query: { page, limit, view: 'summary', keyword: trimmedKeyword, categoryId, tagId, tagIds, tagMatch, isNotice },
        tags: [POST_CACHE_TAG.LIST],
        isPerVisitor: Boolean(trimmedKeyword),
    })
}

export const getPostDetail = async (postId: number) =>
    fetchPublicOrNull(`/api/blog/posts/${postId}`, postDetailApiSchema, { tags: [POST_CACHE_TAG.LIST, POST_CACHE_TAG.DETAIL(postId)] })

export const getPostFeed = async (limit?: number) =>
    fetchPublic('/api/blog/posts/feed', postFeedApiSchema, { query: { limit }, tags: [POST_CACHE_TAG.LIST] })
