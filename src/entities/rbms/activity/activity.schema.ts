import { z } from 'zod'
import { chartLevelSchema, chartRefSchema } from '@entities/rbms/chart/chart-ref.schema'
import { assistGradeSchema, clearLampSchema, playerIdSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

/** One play in a feed: the recent activity of the server, of a player or of the rivals. */
export const activitySchema = z.object({
    score_id: z.string(),
    player: playerIdSchema,
    player_name: z.string(),
    clear: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: countSchema,
    minbp: z.number().int(),
    max_combo: countSchema,
    played_at: z.number().int(),
    scratch_auto: z.boolean(),
    chart: chartRefSchema.extend({ level: chartLevelSchema }),
})

export type Activity = z.infer<typeof activitySchema>
