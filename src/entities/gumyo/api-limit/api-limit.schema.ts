import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'
import { ownerShape } from '@shared/gumyo/lib/owner-shape'

const perMinuteSchema = z.number().int().positive()

export const userApiLimitSchema = z.object({
    ...ownerShape,
    perMinute: perMinuteSchema,
    /** Whether the limit does not count at the moment, because the user is an administrator. */
    isUnlimited: z.boolean(),
    updatedAt: isoDateStringSchema,
})

/** `users` has only those with a limit of their own. */
export const apiLimitOverviewSchema = z.object({
    defaultPerMinute: perMinuteSchema,
    maxPerMinute: perMinuteSchema,
    users: z.array(userApiLimitSchema),
})

export type UserApiLimit = z.infer<typeof userApiLimitSchema>
