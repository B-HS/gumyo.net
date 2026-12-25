import { z } from 'zod'
import { countSchema, createApiDataSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import type { ImageFileRule } from '@shared/lib/image-file'

const BLOG_IMAGE_MAX_MEGABYTES = 10

export const BLOG_IMAGE_ERROR_CODE = {
    TOO_LARGE: 'BLOG_IMAGE_TOO_LARGE',
    INVALID_TYPE: 'BLOG_IMAGE_INVALID_TYPE',
    IN_USE: 'BLOG_IMAGE_IN_USE',
} as const

export const BLOG_IMAGE_FILE_RULE = {
    maxBytes: BLOG_IMAGE_MAX_MEGABYTES * BYTES_PER_MEGABYTE,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
} as const satisfies ImageFileRule

export const blogImageSchema = z.object({
    id: z.string(),
    r2Key: z.string(),
    url: z.string(),
    mimeType: z.string(),
    sizeBytes: countSchema,
    width: z.number().int().nullable(),
    height: z.number().int().nullable(),
    createdAt: isoDateStringSchema,
})

export type BlogImage = z.infer<typeof blogImageSchema>

export type UploadedBlogImage = Pick<BlogImage, 'id' | 'url'>

export const blogImageListApiSchema = createApiDataSchema(z.object({ images: z.array(blogImageSchema) })).transform(({ images }) => images)

export const blogImagePrepareApiSchema = createApiDataSchema(
    z.object({ assetId: z.string(), s3Key: z.string(), uploadToken: z.string(), uploadUrl: z.url() }),
)

export const blogImageDeleteApiSchema = createApiDataSchema(z.object({ id: z.string() }))
