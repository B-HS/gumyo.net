import 'server-only'
import { CATEGORY_CACHE_TAG } from '@entities/category/category'
import {
    postDetailApiSchema,
    postFacetsApiSchema,
    type PostFacetsQuery,
    postFeedApiSchema,
    postListApiSchema,
    type PostListQuery,
    relatedPostsApiSchema,
} from '@entities/post/post.schema'
import { TAG_CACHE_TAG } from '@entities/tag/tag'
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

/**
 * Counts public posts per category and tag under the given filter. `scopeTotal` ignores the filter.
 * A keyword search is limited and never cached, as in `getPostList`.
 */
export const getPostFacets = async ({ keyword, categoryId, tagIds, tagMatch, isNotice }: PostFacetsQuery = {}) => {
    const trimmedKeyword = keyword?.trim()

    return fetchPublic('/api/blog/posts/facets', postFacetsApiSchema, {
        query: { keyword: trimmedKeyword, categoryId, tagIds, tagMatch, isNotice },
        tags: [POST_CACHE_TAG.LIST, CATEGORY_CACHE_TAG, TAG_CACHE_TAG],
        isPerVisitor: Boolean(trimmedKeyword),
    })
}

/** Reads one public post without counting a view. The browser reports views with `reportPostView`. */
export const getPostDetail = async (postId: number) =>
    fetchPublicOrNull(`/api/blog/posts/${postId}`, postDetailApiSchema, {
        query: { track: false },
        tags: [POST_CACHE_TAG.LIST, POST_CACHE_TAG.DETAIL(postId)],
    })

/** Reads the public posts that have the most in common with a post: first those with the same tags, then those of the same category. */
export const getRelatedPosts = async (postId: number, limit?: number) =>
    fetchPublic(`/api/blog/posts/${postId}/related`, relatedPostsApiSchema, { query: { limit }, tags: [POST_CACHE_TAG.LIST] })

export const getPostFeed = async (limit?: number) =>
    fetchPublic('/api/blog/posts/feed', postFeedApiSchema, { query: { limit }, tags: [POST_CACHE_TAG.LIST] })
