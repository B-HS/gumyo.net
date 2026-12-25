import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const POST_COMMENT_ERROR_CODE = { NOT_FOUND: 'BLOG_COMMENT_NOT_FOUND' } as const

export const COMMENT_MAX_LENGTH = 5000

const commentRecordSchema = z.object({
    commentId: entityIdSchema,
    postId: entityIdSchema,
    userId: z.string(),
    userName: z.string(),
    userImage: z.string().nullable(),
    comment: z.string(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
    isHide: z.boolean(),
    isModerated: z.boolean().optional(),
    isSecret: z.boolean().optional(),
    isMasked: z.boolean().optional(),
    isAuthor: z.boolean().optional(),
})

export type CommentRecord = z.infer<typeof commentRecordSchema>

const adminCommentRecordSchema = commentRecordSchema.omit({ userImage: true, isMasked: true, isAuthor: true }).extend({
    postTitle: z.string().nullable(),
    userName: z.string().nullable(),
    userEmail: z.string().nullable(),
    isModerated: z.boolean().default(false),
    isSecret: z.boolean().default(false),
})

export type AdminCommentRecord = z.infer<typeof adminCommentRecordSchema>

const commentBodySchema = z.string().trim().min(1).max(COMMENT_MAX_LENGTH)

export const commentCreateRequestSchema = z.object({ postId: entityIdSchema, comment: commentBodySchema, isHide: z.boolean() })

export type CommentCreateRequest = z.infer<typeof commentCreateRequestSchema>

export const commentUpdateRequestSchema = z.object({ comment: commentBodySchema.optional(), isHide: z.boolean().optional() })

export type CommentUpdateRequest = z.infer<typeof commentUpdateRequestSchema>

export const commentListApiSchema = createApiDataSchema(z.object({ comments: z.array(commentRecordSchema) })).transform(({ comments }) => comments)

export const adminCommentListApiSchema = createApiPageSchema(adminCommentRecordSchema)

export const commentCreateApiSchema = createApiDataSchema(
    z.object({ commentId: entityIdSchema, comment: commentRecordSchema.optional(), commentCount: countSchema.optional() }),
)

export const commentMutationApiSchema = createApiDataSchema(
    z.object({ success: z.literal(true), postId: entityIdSchema, comment: commentRecordSchema.optional() }),
)

export const adminCommentHideApiSchema = createApiDataSchema(
    z.object({ commentId: entityIdSchema, isHide: z.boolean(), isModerated: z.boolean().optional() }),
)

export const adminCommentDeleteApiSchema = createApiDataSchema(z.object({ commentId: entityIdSchema }))
