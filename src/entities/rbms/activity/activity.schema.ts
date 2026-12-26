import { z } from 'zod'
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
    chart: z.object({ md5: z.string(), sha256: z.string(), title: z.string(), artist: z.string(), level: z.number().int().nullable() }),
})

export type Activity = z.infer<typeof activitySchema>
