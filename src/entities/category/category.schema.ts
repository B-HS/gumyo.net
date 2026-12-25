import { z } from 'zod'
import { countSchema, createApiDataSchema, entityIdSchema } from '@shared/api/api-envelope'

export const CATEGORY_ERROR_CODE = {
    NOT_FOUND: 'BLOG_CATEGORY_NOT_FOUND',
    DUPLICATE: 'BLOG_CATEGORY_DUPLICATE',
    HAS_POSTS: 'BLOG_CATEGORY_HAS_POSTS',
} as const

export const CATEGORY_NAME_MAX_LENGTH = 255

const categorySchema = z.object({ categoryId: entityIdSchema, category: z.string(), isHide: z.boolean() })

const categoryItemSchema = categorySchema.extend({ isHide: z.literal(false), postCount: countSchema })

export type CategoryItem = z.infer<typeof categoryItemSchema>

const adminCategoryItemSchema = categorySchema.extend({ postCount: countSchema, totalPostCount: countSchema })

export type AdminCategoryItem = z.infer<typeof adminCategoryItemSchema>

export const categoryCreateRequestSchema = z.object({ category: z.string().trim().min(1).max(CATEGORY_NAME_MAX_LENGTH) })

export const categoryListApiSchema = createApiDataSchema(z.object({ categories: z.array(categoryItemSchema) })).transform(
    ({ categories }) => categories,
)

export const adminCategoryListApiSchema = createApiDataSchema(z.object({ categories: z.array(adminCategoryItemSchema) })).transform(
    ({ categories }) => categories,
)

export const categoryMutationApiSchema = createApiDataSchema(categorySchema)

export const categoryDeleteApiSchema = createApiDataSchema(categorySchema.pick({ categoryId: true }))
