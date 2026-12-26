import { z } from 'zod'
import { UserSummarySchema } from '@entities/iidx-rank/profile/user-summary.dto'

const BlockedUserSchema = UserSummarySchema.pick({ handle: true, name: true, avatarUrl: true })

export const BlockListSchema = z.object({ users: z.array(BlockedUserSchema) })
export type BlockList = z.infer<typeof BlockListSchema>
