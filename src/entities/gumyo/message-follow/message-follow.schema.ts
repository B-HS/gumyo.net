import { z } from 'zod'
import { createApiPageSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { pageParam, textParam } from '@shared/gumyo/lib/list-query'

/** `userId` finds whom the user follows as well as who follows the user. */
export const messageFollowListQuerySchema = z.object({ userId: textParam, page: pageParam })

export type MessageFollowListQuery = z.infer<typeof messageFollowListQuerySchema>

/** Both emails are `null` for those who may not see users. */
const messageFollowSchema = z.object({
    followerId: z.string(),
    followerEmail: z.string().nullable(),
    followingId: z.string(),
    followingEmail: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

export type MessageFollow = z.infer<typeof messageFollowSchema>

export const messageFollowPageApiSchema = createApiPageSchema(messageFollowSchema)
