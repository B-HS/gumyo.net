import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const POST_ERROR_CODE = { NOT_FOUND: 'BLOG_POST_NOT_FOUND', CONFLICT: 'BLOG_POST_CONFLICT' } as const

export const postStatusSchema = z.enum(['draft', 'scheduled', 'published'])

export type PostStatus = z.infer<typeof postStatusSchema>

export const postTagRefSchema = z.object({ tagId: entityIdSchema, tag: z.string() })

export type PostTagRef = z.infer<typeof postTagRefSchema>

export const postFlagsSchema = z.object({ isNotice: z.boolean(), isHide: z.boolean(), isComment: z.boolean() })

export type PostFlags = z.infer<typeof postFlagsSchema>

export const postImageMetaSchema = z.object({ url: z.string(), width: z.number().int().positive(), height: z.number().int().positive() })

export type PostImageMeta = z.infer<typeof postImageMetaSchema>

const postMatchSchema = z.object({ in: z.enum(['title', 'body', 'tag']), excerpt: z.string() })

export type PostMatch = z.infer<typeof postMatchSchema>

export const postListItemSchema = postFlagsSchema.extend({
    postId: entityIdSchema,
    categoryId: entityIdSchema.nullable(),
    categoryName: z.string().nullable(),
    title: z.string(),
    excerpt: z.string(),
    readingMinutes: z.number().int().positive(),
    commentCount: countSchema,
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
    publishedAt: isoDateStringSchema.nullable(),
    status: postStatusSchema,
    hasDraft: z.boolean(),
    views: countSchema,
    isPublished: z.boolean(),
    tags: z.array(postTagRefSchema),
    match: postMatchSchema.optional(),
})

export type PostListItem = z.infer<typeof postListItemSchema>

export const postDetailSchema = postListItemSchema.extend({ description: z.string(), images: z.array(postImageMetaSchema) })

export type PostDetail = z.infer<typeof postDetailSchema>

const adjacentPostSchema = z.object({
    postId: entityIdSchema,
    title: z.string(),
    categoryId: entityIdSchema.nullable(),
    categoryName: z.string().nullable(),
    publishedAt: isoDateStringSchema,
})

const postDetailResponseSchema = z.object({ post: postDetailSchema, prev: adjacentPostSchema.nullable(), next: adjacentPostSchema.nullable() })

export type PostDetailResponse = z.infer<typeof postDetailResponseSchema>

const feedPostSchema = postListItemSchema
    .pick({ postId: true, title: true, excerpt: true, categoryId: true, categoryName: true, tags: true, updatedAt: true })
    .extend({ publishedAt: isoDateStringSchema })

const postFacetsSchema = z.object({
    scopeTotal: countSchema,
    categories: z.array(z.object({ categoryId: entityIdSchema, category: z.string(), isHide: z.boolean(), count: countSchema })),
    tags: z.array(postTagRefSchema.extend({ count: countSchema })),
})

export type PostFacets = z.infer<typeof postFacetsSchema>

export type PostListSort = 'createdAt' | 'publishedAt' | 'updatedAt' | 'views'

export type PostListOrder = 'asc' | 'desc'

export type PostListStatus = 'all' | 'published' | 'scheduled' | 'draft' | 'hidden' | 'revising'

type BooleanQueryValue = 'true' | 'false'

export type PostListQuery = {
    page?: number
    limit?: number
    keyword?: string
    categoryId?: number
    tagId?: number
    tagIds?: string
    tagMatch?: 'any' | 'all'
    isNotice?: BooleanQueryValue
    isPublished?: BooleanQueryValue
    isHide?: BooleanQueryValue
    status?: PostListStatus
}

export type PostFacetsQuery = Pick<PostListQuery, 'keyword' | 'categoryId' | 'tagIds' | 'tagMatch' | 'isNotice'>

export const postListApiSchema = createApiPageSchema(postListItemSchema)

export const postFacetsApiSchema = createApiDataSchema(postFacetsSchema)

export const postDetailApiSchema = createApiDataSchema(postDetailResponseSchema)

export const postFeedApiSchema = createApiDataSchema(z.object({ posts: z.array(feedPostSchema) })).transform(({ posts }) => posts)
