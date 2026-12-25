import { z } from 'zod'
import { blogImageSchema } from '@entities/blog-image/blog-image.schema'
import { countSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'

const adminBlogImageSchema = blogImageSchema.extend({
    bucket: z.string(),
    uploadedBy: z.object({ id: z.string(), email: z.string().nullable() }).nullable(),
    usedBy: z.object({
        posts: z.array(z.object({ postId: entityIdSchema, title: z.string(), isDraft: z.boolean() })),
        messageCount: countSchema,
    }),
})

export type AdminBlogImage = z.infer<typeof adminBlogImageSchema>

export type BlogImageUsage = 'all' | 'post' | 'message' | 'unused'

export const adminBlogImageListApiSchema = createApiPageSchema(adminBlogImageSchema)
