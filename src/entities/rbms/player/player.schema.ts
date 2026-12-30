import { z } from 'zod'
import { chartRefSchema } from '@entities/rbms/chart/chart-ref.schema'
import { playDaySchema } from '@entities/rbms/player/play-day.schema'
import { lampCountSchema } from '@entities/rbms/score/lamp-count.schema'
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
    lamps: z.array(lampCountSchema),
    scratch_auto_charts: countSchema,
})

export const playerPlayDaysSchema = z.object({ days: z.array(playDaySchema), total_plays: countSchema, total_ms: countSchema })

const ratingBestSchema = z.object({
    clear: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: countSchema,
    total_notes: countSchema,
    minbp: countSchema,
    scratch_auto: z.boolean(),
})

const ratedChartSchema = chartRefSchema.omit({ sha256: true }).extend({ level: z.string() })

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
export type PlayerPlayDay = z.infer<typeof playDaySchema>
export type PlayerPlayDays = z.infer<typeof playerPlayDaysSchema>
export type RatingBest = z.infer<typeof ratingBestSchema>
export type RatingCandidate = z.infer<typeof ratingCandidateSchema>
export type PlayerRating = z.infer<typeof playerRatingSchema>
export type PlayerRecentParams = { page: number; limit: number }
