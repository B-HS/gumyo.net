'use server'

import { z } from 'zod'
import { createPostCommentCacheTag } from '@entities/post-comment/post-comment'
import {
    adminCommentDeleteApiSchema,
    adminCommentHideApiSchema,
    commentCreateApiSchema,
    type CommentCreateRequest,
    commentCreateRequestSchema,
    commentMutationApiSchema,
    type CommentUpdateRequest,
    commentUpdateRequestSchema,
} from '@entities/post-comment/post-comment.schema'
import { POST_CACHE_TAG } from '@entities/post/post'
import { entityIdSchema } from '@shared/api/api-envelope'
import { runHubAction } from '@shared/api/run-hub-action'

const commentTargetSchema = z.object({ commentId: entityIdSchema, postId: entityIdSchema })

const createCommentTags = ({ postId }: { postId: number }) => [createPostCommentCacheTag(postId), POST_CACHE_TAG.DETAIL(postId)]

export const createCommentAction = async (input: CommentCreateRequest) =>
    runHubAction({
        input,
        inputSchema: commentCreateRequestSchema,
        request: (body) => ({ method: 'POST', path: '/api/blog/comments', body }),
        responseSchema: commentCreateApiSchema,
        invalidate: createCommentTags,
    })

export const updateCommentAction = async (commentId: number, postId: number, input: CommentUpdateRequest) =>
    runHubAction({
        input: { commentId, postId, body: input },
        inputSchema: commentTargetSchema.extend({ body: commentUpdateRequestSchema }),
        request: (parsed) => ({ method: 'PATCH', path: `/api/blog/comments/${parsed.commentId}`, body: parsed.body }),
        responseSchema: commentMutationApiSchema,
        invalidate: (_input, result) => createCommentTags(result),
    })

export const deleteCommentAction = async (commentId: number, postId: number) =>
    runHubAction({
        input: { commentId, postId },
        inputSchema: commentTargetSchema,
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/comments/${parsed.commentId}` }),
        responseSchema: commentMutationApiSchema,
        invalidate: (_input, result) => createCommentTags(result),
    })

export const adminHideCommentAction = async (commentId: number, postId: number, isHide: boolean) =>
    runHubAction({
        input: { commentId, postId, isHide },
        inputSchema: commentTargetSchema.extend({ isHide: z.boolean() }),
        request: (parsed) => ({ method: 'PATCH', path: `/api/blog/admin/comments/${parsed.commentId}`, body: { isHide: parsed.isHide } }),
        responseSchema: adminCommentHideApiSchema,
        invalidate: createCommentTags,
    })

export const adminDeleteCommentAction = async (commentId: number, postId: number) =>
    runHubAction({
        input: { commentId, postId },
        inputSchema: commentTargetSchema,
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/admin/comments/${parsed.commentId}` }),
        responseSchema: adminCommentDeleteApiSchema,
        invalidate: createCommentTags,
    })
