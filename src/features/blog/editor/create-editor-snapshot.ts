import type { PostEditorResponse } from '@entities/post/post-admin.schema'
import type { EditorSnapshot } from '@features/blog/editor/editor.type'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'

const EMPTY_SNAPSHOT: EditorSnapshot = {
    saved: {
        postId: null,
        status: 'unsaved',
        publishedAt: null,
        revision: null,
        hasDraft: false,
        draftSavedAt: null,
        isPublicHidden: false,
        createdAt: null,
        updatedAt: null,
    },
    values: EMPTY_EDITOR_VALUES,
    publicValues: null,
    isDraftStale: false,
    serverSavedAt: null,
    commentCount: 0,
    categoryRefs: [],
    tagRefs: [],
    bodyImages: [],
}

const toCategoryRefs = ({ categoryId, categoryName }: { categoryId: number | null; categoryName?: string | null }) =>
    categoryId !== null && categoryName ? [{ categoryId, category: categoryName }] : []

/**
 * Turns the admin editor response into the editor's starting state.
 * A published post opens its working copy when one exists; drafts and scheduled posts open the post row itself.
 * A stale working copy takes notice · hide · comment settings from the public post, so publishing it cannot undo them.
 * The names of the categories and tags cover both the working copy and the public post, because discarding the copy goes back to the public values.
 * @param response - `GET /api/blog/admin/posts/:id` data, or `null` for a new post
 */
export const createEditorSnapshot = (response: PostEditorResponse | null): EditorSnapshot => {
    if (!response) return EMPTY_SNAPSHOT

    const { post, draft, revision } = response
    const publicValues = {
        title: post.title,
        description: post.description,
        categoryId: post.categoryId,
        tagIds: post.tags.map((tag) => tag.tagId),
        isNotice: post.isNotice,
        isHide: post.isHide,
        isComment: post.isComment,
    }
    const draftValues = draft
        ? {
              title: draft.title,
              description: draft.description,
              categoryId: draft.categoryId,
              tagIds: draft.tagIds,
              isNotice: draft.isStale ? post.isNotice : draft.isNotice,
              isHide: draft.isStale ? post.isHide : draft.isHide,
              isComment: draft.isStale ? post.isComment : draft.isComment,
          }
        : null

    const publicCategoryRefs = toCategoryRefs(post)
    const draftCategoryRefs = draft && draft.categoryId !== post.categoryId ? toCategoryRefs(draft) : []
    const draftTagRefs = (draft?.tags ?? []).filter((ref) => !post.tags.some((tag) => tag.tagId === ref.tagId))

    return {
        saved: {
            postId: post.postId,
            status: post.status,
            publishedAt: post.publishedAt,
            revision,
            hasDraft: draft !== null,
            draftSavedAt: draft?.savedAt ?? null,
            isPublicHidden: post.isHide,
            createdAt: post.createdAt,
            updatedAt: post.updatedAt,
        },
        values: draftValues ?? publicValues,
        publicValues,
        isDraftStale: draft?.isStale ?? false,
        serverSavedAt: draft?.savedAt ?? post.updatedAt,
        commentCount: post.commentCount,
        categoryRefs: [...publicCategoryRefs, ...draftCategoryRefs],
        tagRefs: [...post.tags, ...draftTagRefs],
        bodyImages: draft?.images ?? post.images,
    }
}
