import 'server-only'
import { adminPostCountsApiSchema, adminPostListApiSchema, postEditorApiSchema } from '@entities/post/post-admin.schema'
import {
    postFacetsApiSchema,
    type PostFacetsQuery,
    type PostListOrder,
    type PostListQuery,
    type PostListSort,
    type PostListStatus,
} from '@entities/post/post.schema'
import { fetchAsViewer, fetchAsViewerOrNull } from '@shared/api/hub-server-fetch'

type AdminPostListQuery = PostListQuery & { status: PostListStatus; sort?: PostListSort; order?: PostListOrder }

/** Lists posts of any status for the signed-in editor. Each item has a `revision` once the hub sends it. */
export const getAdminPostList = async ({
    page,
    limit,
    keyword,
    categoryId,
    tagId,
    tagIds,
    tagMatch,
    isNotice,
    isPublished,
    isHide,
    status,
    sort,
    order,
}: AdminPostListQuery) =>
    fetchAsViewer('/api/blog/posts', adminPostListApiSchema, {
        page,
        limit,
        view: 'summary',
        keyword: keyword?.trim(),
        categoryId,
        tagId,
        tagIds,
        tagMatch,
        isNotice,
        isPublished,
        isHide,
        status,
        sort,
        order,
    })

/** Counts posts of one status per category and tag for the signed-in editor, hidden categories included. */
export const getAdminPostFacets = async ({ keyword, categoryId, tagIds, tagMatch, isNotice, status }: PostFacetsQuery & { status: PostListStatus }) =>
    fetchAsViewer('/api/blog/posts/facets', postFacetsApiSchema, { keyword: keyword?.trim(), categoryId, tagIds, tagMatch, isNotice, status })

export const getPostEditorState = async (postId: number) => fetchAsViewerOrNull(`/api/blog/admin/posts/${postId}`, postEditorApiSchema)

export const getAdminPostCounts = async () => fetchAsViewer('/api/blog/admin/posts/counts', adminPostCountsApiSchema)
