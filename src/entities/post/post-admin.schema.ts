import { z } from 'zod'
import {
    postDetailSchema,
    postFlagsSchema,
    postImageMetaSchema,
    postListItemSchema,
    postStatusSchema,
    postTagRefSchema,
} from '@entities/post/post.schema'
import {
    countSchema,
    createApiDataSchema,
    createApiPageSchema,
    entityIdSchema,
    isoDateStringSchema,
    offsetIsoDateStringSchema,
} from '@shared/api/api-envelope'

const adminPostListItemSchema = postListItemSchema.extend({ revision: z.string().optional() })

export type AdminPostListItem = z.infer<typeof adminPostListItemSchema>

const postContentInputSchema = postFlagsSchema.extend({
    title: z.string(),
    description: z.string(),
    categoryId: entityIdSchema.nullable(),
    tagIds: z.array(entityIdSchema),
})

export const postCreateRequestSchema = postContentInputSchema.partial().extend({
    isPublished: z.boolean().optional(),
    publishedAt: offsetIsoDateStringSchema.nullable().optional(),
    createKey: z.uuid().optional(),
})

export type PostCreateRequest = z.infer<typeof postCreateRequestSchema>

const postMutationResultSchema = z.object({
    postId: entityIdSchema,
    status: postStatusSchema,
    publishedAt: isoDateStringSchema.nullable(),
    revision: z.string(),
})

export type PostMutationResult = z.infer<typeof postMutationResultSchema>

export const postFlagsUpdateRequestSchema = postFlagsSchema.partial().extend({ revision: z.string().optional() })

export type PostFlagsUpdateRequest = z.infer<typeof postFlagsUpdateRequestSchema>

const postDraftSchema = postContentInputSchema.extend({
    savedAt: isoDateStringSchema,
    revision: z.number().int(),
    baseRevision: z.number().int(),
    isStale: z.boolean(),
    categoryName: z.string().nullable().optional(),
    tags: z.array(postTagRefSchema).optional(),
    images: z.array(postImageMetaSchema).optional(),
    readingMinutes: z.number().int().positive().optional(),
})

const postEditorResponseSchema = z.object({ post: postDetailSchema, draft: postDraftSchema.nullable(), revision: z.string() })

export type PostEditorResponse = z.infer<typeof postEditorResponseSchema>

export const postDraftSaveRequestSchema = postContentInputSchema.extend({ revision: z.string(), force: z.boolean().optional() })

export type PostDraftSaveRequest = z.infer<typeof postDraftSaveRequestSchema>

export const postUnpublishRequestSchema = z.object({ content: postContentInputSchema, revision: z.string(), force: z.boolean().optional() })

export type PostUnpublishRequest = z.infer<typeof postUnpublishRequestSchema>

export const postPublishRequestSchema = postUnpublishRequestSchema.extend({ publishedAt: offsetIsoDateStringSchema.nullable().optional() })

export type PostPublishRequest = z.infer<typeof postPublishRequestSchema>

const adminPostCountsSchema = z.object({
    published: countSchema,
    scheduled: countSchema,
    draft: countSchema,
    hidden: countSchema,
    revising: countSchema,
})

export type AdminPostCounts = z.infer<typeof adminPostCountsSchema>

export const adminPostListApiSchema = createApiPageSchema(adminPostListItemSchema)

export const adminPostCountsApiSchema = createApiDataSchema(adminPostCountsSchema)

export const postEditorApiSchema = createApiDataSchema(postEditorResponseSchema)

export const postMutationApiSchema = createApiDataSchema(postMutationResultSchema)

export const postDraftSaveApiSchema = createApiDataSchema(
    z.object({ postId: entityIdSchema, target: z.enum(['post', 'draft']), revision: z.string(), savedAt: isoDateStringSchema }),
)

export const postDraftDiscardApiSchema = createApiDataSchema(z.object({ postId: entityIdSchema, discarded: z.boolean(), revision: z.string() }))

export const postPublishApiSchema = createApiDataSchema(
    postMutationResultSchema.extend({ status: postStatusSchema.extract(['scheduled', 'published']), publishedAt: isoDateStringSchema }),
)

export const postUnpublishApiSchema = createApiDataSchema(
    z.object({ postId: entityIdSchema, status: postStatusSchema.extract(['draft']), revision: z.string() }),
)

export const postDeleteApiSchema = createApiDataSchema(z.object({ postId: entityIdSchema }))
