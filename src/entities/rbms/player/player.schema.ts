import { z } from 'zod'
import { assistGradeSchema, clearLampSchema, extraSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

const RATING_STEP_LAMPS = ['Easy', 'Hard', 'ExHard', 'FullCombo'] as const
const RATING_STEP_RANKS = ['A', 'AA', 'AAA'] as const

export const playerProfileSchema = z.object({
    id: z.string(),
    name: z.string(),
    total_plays: countSchema,
    rank_points: z.number(),
    extra: extraSchema,
})

export const playerStatsSchema = z.object({
    total_plays: countSchema,
    cleared: countSchema,
    lamps: z.array(z.object({ clear: clearLampSchema, assist_grade: assistGradeSchema, count: countSchema })),
    scratch_auto_charts: countSchema,
})

const playerPlayDaySchema = z.object({ date: z.string(), plays: countSchema, play_ms: countSchema })

export const playerPlayDaysSchema = z.object({ days: z.array(playerPlayDaySchema), total_plays: countSchema, total_ms: countSchema })

const ratingBestSchema = z.object({
    clear: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: countSchema,
    total_notes: countSchema,
    minbp: countSchema,
    scratch_auto: z.boolean(),
})

const ratedChartSchema = z.object({ md5: z.string(), title: z.string(), artist: z.string(), level: z.string() })

const ratingEntrySchema = ratedChartSchema.extend({
    best: ratingBestSchema,
    points: z.object({ level: z.number(), score: z.number(), lamp: z.number(), total: z.number() }),
})

const ratingCandidateSchema = ratedChartSchema.extend({
    best: ratingBestSchema.nullable(),
    step: z.discriminatedUnion('kind', [
        z.object({ kind: z.literal('lamp'), lamp: z.enum(RATING_STEP_LAMPS) }),
        z.object({ kind: z.literal('rank'), rank: z.enum(RATING_STEP_RANKS) }),
    ]),
    gain: z.number(),
})

export const playerRatingSchema = z.object({
    total: z.number(),
    normal_total: z.number(),
    average: z.number(),
    counted_charts: countSchema,
    rated_charts: countSchema,
    chart_limit: countSchema,
    entries: z.array(ratingEntrySchema),
    candidates: z.array(ratingCandidateSchema),
})

export type PlayerProfile = z.infer<typeof playerProfileSchema>
export type PlayerStats = z.infer<typeof playerStatsSchema>
export type PlayerPlayDay = z.infer<typeof playerPlayDaySchema>
export type PlayerPlayDays = z.infer<typeof playerPlayDaysSchema>
export type RatingBest = z.infer<typeof ratingBestSchema>
export type RatingEntry = z.infer<typeof ratingEntrySchema>
export type RatingCandidate = z.infer<typeof ratingCandidateSchema>
export type PlayerRating = z.infer<typeof playerRatingSchema>
export type PlayerRecentParams = { page: number; limit: number }
