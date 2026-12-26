import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'

export const publicAddressesSchema = z.object({
    boards: z.array(z.object({ key: z.string(), createdAt: isoDateStringSchema })),
    trips: z.array(z.object({ shareSlug: z.string(), updatedAt: isoDateStringSchema })),
    posts: z.array(z.object({ id: z.string(), boardKey: z.string(), updatedAt: isoDateStringSchema })),
    profiles: z.array(z.object({ username: z.string(), updatedAt: isoDateStringSchema })),
})
