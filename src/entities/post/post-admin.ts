import 'server-only'
import { adminPostCountsApiSchema, adminPostListApiSchema, postEditorApiSchema } from '@entities/post/post-admin.schema'
import type { PostListOrder, PostListQuery, PostListSort, PostListStatus } from '@entities/post/post.schema'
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

export const getPostEditorState = async (postId: number) => fetchAsViewerOrNull(`/api/blog/admin/posts/${postId}`, postEditorApiSchema)

export const getAdminPostCounts = async () => fetchAsViewer('/api/blog/admin/posts/counts', adminPostCountsApiSchema)
