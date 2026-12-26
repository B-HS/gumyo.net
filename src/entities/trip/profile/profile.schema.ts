import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'

const nullableText = z.string().nullable()

export const profileSettingsSchema = z.object({
    name: z.string(),
    username: nullableText,
    image: nullableText,
    bannerUrl: nullableText,
    bio: nullableText,
})

/** `isBlocked` tells whether the visitor blocked them. Only administrators get `isBanned`. */
export const publicProfileSchema = profileSettingsSchema.extend({
    id: z.string(),
    points: z.number().int(),
    createdAt: isoDateStringSchema,
    isBlocked: z.boolean(),
    isBanned: z.boolean().optional(),
})
