import { z } from 'zod'
import { AI_EVIDENCE_GRADES, aiDataNoticeSchema } from '@entities/rbms/ai/ai.schema'

export const AI_PROFILE_SAMPLE_LEVELS = ['high', 'medium', 'low', 'insufficient'] as const

const PROFILE_CELL_UNITS = ['ex_residual', 'ms', 'ratio'] as const

const PROFILE_ITEM_UNITS = [...PROFILE_CELL_UNITS, 'nps'] as const

const PROFILE_LEANINGS = ['weakness', 'strength'] as const

const evidenceSchema = z.enum(AI_EVIDENCE_GRADES)
const sampleLevelSchema = z.enum(AI_PROFILE_SAMPLE_LEVELS)

const profileTimingSchema = z.object({
    mean_ms: z.number(),
    sd_ms: z.number(),
    fast_mean_ms: z.number(),
    slow_mean_ms: z.number(),
    fast_share: z.number(),
})

export const aiWeaknessSchema = z.object({
    key: z.string(),
    kind: z.string(),
    label_tags: z.array(z.string()),
    value: z.number().nullable(),
    unit: z.enum(PROFILE_ITEM_UNITS),
    evidence: evidenceSchema,
    sample_level: sampleLevelSchema,
    notes: z.number().int(),
    charts: z.number().int(),
    plays: z.number().int(),
    severity: z.number(),
    trend_delta: z.number().nullable(),
    selectable_for_folder: z.boolean(),
    training_kinds: z.array(z.string()),
})

const aiProfileCellSchema = z.object({
    key: z.string(),
    kind: z.string(),
    value: z.number().nullable(),
    unit: z.enum(PROFILE_CELL_UNITS),
    ex_ratio: z.number().nullable(),
    bp_rate: z.number().nullable(),
    timing: profileTimingSchema.nullable(),
    notes: z.number().int(),
    charts: z.number().int(),
    plays: z.number().int(),
    auto_plays: z.number().int(),
    p_value: z.number().nullable(),
    q_threshold: z.number().nullable(),
    evidence: evidenceSchema,
    leaning: z.enum(PROFILE_LEANINGS).nullable(),
    sample_level: sampleLevelSchema,
    trend_delta: z.number().nullable(),
    interaction: z.number().nullable(),
})

export const aiProfileSchema = z.object({
    profile_version: z.number().int(),
    window: z.object({
        from: z.number().int(),
        to: z.number().int(),
        days: z.number().int(),
        plays: z.number().int(),
        charts: z.number().int(),
        notes: z.number().int(),
        stale: z.number().int(),
        auto_plays: z.number().int(),
        training_plays: z.number().int(),
    }),
    density: z.object({
        curve: z.array(
            z.object({
                from_nps: z.number(),
                to_nps: z.number().nullable(),
                notes: z.number().int(),
                charts: z.number().int(),
                ex_ratio: z.number(),
                ex_fit: z.number(),
                bp_rate: z.number(),
                bp_fit: z.number(),
            }),
        ),
        baseline_ex: z.number().nullable(),
        comfort_nps: z.number().nullable(),
        limit_nps_ex: z.number().nullable(),
        limit_nps_bp: z.number().nullable(),
        max_seen_nps: z.number().nullable(),
        peak_seen_2s: z.number().nullable(),
        ceiling_reached_ex: z.boolean(),
        evidence: evidenceSchema,
        sustained_minus_burst: z.object({ value: z.number().nullable(), evidence: evidenceSchema, sample_level: sampleLevelSchema }),
    }),
    cells: z.array(aiProfileCellSchema),
    weaknesses: z.array(aiWeaknessSchema),
    strengths: z.array(aiWeaknessSchema),
    bp_runs: z.object({
        longest_mean: z.number().nullable(),
        histogram: z.record(z.string(), z.number().int()),
        recovery_median: z.number().nullable(),
    }),
    gauge: z.object({ drops_per_play: z.number().nullable(), drop_mean_nps: z.number().nullable(), overall_mean_nps: z.number().nullable() }),
    soflan: z.object({ events: z.number().int(), adjusted_share: z.number().nullable() }),
    notice: aiDataNoticeSchema,
})

export type AiProfileSampleLevel = (typeof AI_PROFILE_SAMPLE_LEVELS)[number]
export type AiWeakness = z.infer<typeof aiWeaknessSchema>
export type AiProfileCell = z.infer<typeof aiProfileCellSchema>
export type AiProfile = z.infer<typeof aiProfileSchema>

/** The weaknesses that a training chart can be made for: those with at least one pattern to lay out. */
export const listTrainableWeaknesses = (weaknesses: readonly AiWeakness[]) => weaknesses.filter(({ training_kinds }) => training_kinds.length > 0)

/** Whether the server can pick the weakness itself, which takes one with a sample that is not too small. */
export const canPickTrainingFocus = (weaknesses: readonly AiWeakness[]) =>
    listTrainableWeaknesses(weaknesses).some(({ sample_level }) => sample_level !== 'insufficient')
