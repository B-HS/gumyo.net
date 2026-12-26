import { z } from 'zod'
import { displayedDanSchema } from '@entities/rbms/dan/dan.schema'
import { playerProfileSchema } from '@entities/rbms/player/player.schema'
import { countSchema } from '@shared/api/api-envelope'

export const PLAYER_SORTS = ['cleared', 'rating', 'played', 'plays'] as const

export const DEFAULT_PLAYER_SORT = PLAYER_SORTS[0]

export const leaderboardPlayerSchema = playerProfileSchema.extend({
    dans: z.array(displayedDanSchema),
    cleared_charts: countSchema,
    played_charts: countSchema,
    rating: z.number(),
})

export type LeaderboardPlayer = z.infer<typeof leaderboardPlayerSchema>
export type PlayerSort = (typeof PLAYER_SORTS)[number]
export type PlayerLeaderboardParams = { sort: PlayerSort; page: number; limit: number; include_scratch_auto: boolean }
