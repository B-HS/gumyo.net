'use server'

import { z } from 'zod'
import { CATEGORY_CACHE_TAG } from '@entities/category/category'
import { createPostCommentCacheTag } from '@entities/post-comment/post-comment'
import { POST_CACHE_TAG } from '@entities/post/post'
import {
    type PostCreateRequest,
    postCreateRequestSchema,
    postDeleteApiSchema,
    postDraftDiscardApiSchema,
    postDraftSaveApiSchema,
    type PostDraftSaveRequest,
    postDraftSaveRequestSchema,
    type PostFlagsUpdateRequest,
    postFlagsUpdateRequestSchema,
    postMutationApiSchema,
    postPublishApiSchema,
    type PostPublishRequest,
    postPublishRequestSchema,
    postUnpublishApiSchema,
    type PostUnpublishRequest,
    postUnpublishRequestSchema,
} from '@entities/post/post-admin.schema'
import { TAG_CACHE_TAG } from '@entities/tag/tag'
import { entityIdSchema } from '@shared/api/api-envelope'
import { runHubAction } from '@shared/api/run-hub-action'

const postTargetSchema = z.object({ postId: entityIdSchema })
const POST_LIST_TAGS = [POST_CACHE_TAG.LIST, CATEGORY_CACHE_TAG, TAG_CACHE_TAG]

const createPostTags = (postId: number) => [...POST_LIST_TAGS, POST_CACHE_TAG.DETAIL(postId)]

export const createPostAction = async (input: PostCreateRequest) =>
    runHubAction({
        input,
        inputSchema: postCreateRequestSchema,
        request: (body) => ({ method: 'POST', path: '/api/blog/posts', body }),
        responseSchema: postMutationApiSchema,
        invalidate: (body) => (body.isPublished ? POST_LIST_TAGS : []),
    })

export const savePostDraftAction = async (postId: number, input: PostDraftSaveRequest) =>
    runHubAction({
        input: { postId, body: input },
        inputSchema: postTargetSchema.extend({ body: postDraftSaveRequestSchema }),
        request: (parsed) => ({ method: 'PUT', path: `/api/blog/posts/${parsed.postId}/draft`, body: parsed.body }),
        responseSchema: postDraftSaveApiSchema,
        invalidate: () => [],
    })

export const discardPostDraftAction = async (postId: number) =>
    runHubAction({
        input: { postId },
        inputSchema: postTargetSchema,
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/posts/${parsed.postId}/draft` }),
        responseSchema: postDraftDiscardApiSchema,
        invalidate: () => [],
    })

export const publishPostAction = async (postId: number, input: PostPublishRequest) =>
    runHubAction({
        input: { postId, body: input },
        inputSchema: postTargetSchema.extend({ body: postPublishRequestSchema }),
        request: (parsed) => ({ method: 'POST', path: `/api/blog/posts/${parsed.postId}/publish`, body: parsed.body }),
        responseSchema: postPublishApiSchema,
        invalidate: (parsed) => createPostTags(parsed.postId),
    })

export const unpublishPostAction = async (postId: number, input: PostUnpublishRequest) =>
    runHubAction({
        input: { postId, body: input },
        inputSchema: postTargetSchema.extend({ body: postUnpublishRequestSchema }),
        request: (parsed) => ({ method: 'POST', path: `/api/blog/posts/${parsed.postId}/unpublish`, body: parsed.body }),
        responseSchema: postUnpublishApiSchema,
        invalidate: (parsed) => createPostTags(parsed.postId),
    })

export const updatePostFlagsAction = async (postId: number, input: PostFlagsUpdateRequest) =>
    runHubAction({
        input: { postId, body: input },
        inputSchema: postTargetSchema.extend({ body: postFlagsUpdateRequestSchema }),
        request: (parsed) => ({ method: 'PUT', path: `/api/blog/posts/${parsed.postId}`, body: parsed.body }),
        responseSchema: postMutationApiSchema,
        invalidate: (parsed) => createPostTags(parsed.postId),
    })

/**
 * Publishes a post as it is stored, or takes it down. Taking down a scheduled post turns it into a draft.
 * The editor uses `publishPostAction` instead, which also sends the content and its revision.
 */
export const setPostPublishedAction = async (postId: number, isPublished: boolean) =>
    runHubAction({
        input: { postId, isPublished },
        inputSchema: postTargetSchema.extend({ isPublished: z.boolean() }),
        request: (parsed) => ({ method: 'PUT', path: `/api/blog/posts/${parsed.postId}`, body: { isPublished: parsed.isPublished } }),
        responseSchema: postMutationApiSchema,
        invalidate: (parsed) => createPostTags(parsed.postId),
    })

export const deletePostAction = async (postId: number) =>
    runHubAction({
        input: { postId },
        inputSchema: postTargetSchema,
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/admin/posts/${parsed.postId}` }),
        responseSchema: postDeleteApiSchema,
        invalidate: (parsed) => [...createPostTags(parsed.postId), createPostCommentCacheTag(parsed.postId)],
    })
