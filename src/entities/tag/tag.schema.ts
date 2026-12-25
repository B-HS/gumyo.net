import { z } from 'zod'
import { countSchema, createApiDataSchema, entityIdSchema } from '@shared/api/api-envelope'

export const TAG_ERROR_CODE = { DUPLICATE: 'BLOG_TAG_DUPLICATE' } as const

export const TAG_NAME_MAX_LENGTH = 255

const tagItemSchema = z.object({ tagId: entityIdSchema, tag: z.string(), postCount: countSchema })

export type TagItem = z.infer<typeof tagItemSchema>

export const tagCreateRequestSchema = z.object({ tag: z.string().trim().min(1).max(TAG_NAME_MAX_LENGTH) })

export const tagListApiSchema = createApiDataSchema(z.object({ tags: z.array(tagItemSchema) })).transform(({ tags }) => tags)

export const tagCreateApiSchema = createApiDataSchema(tagItemSchema.omit({ postCount: true }))

export const tagDeleteApiSchema = createApiDataSchema(z.object({ tagId: entityIdSchema, removedFromPosts: countSchema }))
