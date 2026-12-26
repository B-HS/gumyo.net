import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** Both lists start with what changed last. */
export const SitemapSchema = z.object({
    posts: z.array(z.object({ id: z.string(), updatedAt: isoDateStringSchema })),
    profiles: z.array(z.object({ handle: z.string(), updatedAt: isoDateStringSchema })),
})
