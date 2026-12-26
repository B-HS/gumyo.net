import { z } from 'zod'
import { AI_GAUGE_NAMES } from '@entities/rbms/ai-play/ai-play-names.constant'
import { aiDataNoticeSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'
import { assistGradeSchema, clearLampSchema, gaugeTypeSchema } from '@entities/rbms/score/score.schema'

const AI_GAUGE_OUTCOMES = ['cleared', 'failed', 'unknown'] as const

const AI_RUN_ENDS = ['finished', 'gauge_empty', 'left'] as const

const AI_COMPARE_TARGETS = ['best', 'rival'] as const

const AI_COMPARE_MODES = ['segments', 'totals', 'none'] as const

const AI_COMPARE_REASONS = ['no_other_play', 'note_layout_differs', 'rival_not_sharing', 'rival_no_trace', 'rival_no_record', 'not_a_rival'] as const

const SCORE_ID_PATTERN = /^[A-Za-z0-9_-]{1,36}$/

const tagCountSchema = z.object({ tag: z.string(), notes: z.number().int() })

const aiCoachOutputSchema = z.object({
    summary: z.string(),
    segments: z.array(z.object({ segment_id: z.string(), diagnosis: z.string(), advice: z.string() })),
    next_try: z.string(),
})

const coachSegmentSchema = z.object({
    key: z.string(),
    id: z.string(),
    from_ms: z.number().int(),
    to_ms: z.number().int(),
    chart_notes: z.number().int(),
    notes: z.number().int(),
    ex_ratio: z.number().nullable(),
    bp: z.number().int(),
    combo_breaks: z.number().int(),
    fast: z.number().int(),
    slow: z.number().int(),
    top_tags: z.array(tagCountSchema),
    gauge: z.number().nullable(),
    peak_nps: z.number().optional(),
})

const bpRunSchema = z.object({
    from_ms: z.number().int(),
    to_ms: z.number().int(),
    length: z.number().int(),
    start_nps: z.number(),
    recovery_notes: z.number().int().nullable(),
    preceding_tags: z.array(tagCountSchema),
})

const playChartSchema = z.object({ sha256: z.string(), md5: z.string().nullable(), title: z.string(), artist: z.string() })

const gaugeCurveSchema = z.object({
    gauge: z.enum(AI_GAUGE_NAMES),
    end: z.number(),
    cleared: z.boolean().nullable(),
    outcome: z.enum(AI_GAUGE_OUTCOMES),
})

export const aiCoachSchema = z.object({
    play: z.object({
        score_id: z.string(),
        played_at: z.number().int(),
        chart: playChartSchema,
        lamp: clearLampSchema,
        assist_grade: assistGradeSchema,
        ex_score: z.number().int(),
        max_ex_score: z.number().int(),
        minbp: z.number().int(),
        random: z.string(),
        gauge: gaugeTypeSchema,
        scratch_auto: z.boolean(),
    }),
    analysis: z
        .object({
            run_end: z.enum(AI_RUN_ENDS),
            overall: z.object({ notes: z.number().int(), ex_ratio: z.number().nullable() }),
            segments: z.array(coachSegmentSchema),
            problem_segments: z.array(z.string()),
            drops: z.array(z.object({ key: z.string(), from_ms: z.number().int(), to_ms: z.number().int(), drop: z.number() })),
            gauge: z.object({ selected: z.enum(AI_GAUGE_NAMES).nullable(), interval_ms: z.number().int(), curves: z.array(gaugeCurveSchema) }),
            pattern_join: z.string(),
            bp_runs: z.array(bpRunSchema).optional(),
            profile_keys: z.array(z.string()).optional(),
            drop_contexts: z
                .array(
                    z.object({
                        from_ms: z.number().int(),
                        to_ms: z.number().int(),
                        chart_notes: z.number().int(),
                        bp: z.number().int(),
                        mean_nps: z.number(),
                        top_tags: z.array(tagCountSchema),
                    }),
                )
                .optional(),
        })
        .nullable(),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiCoachOutputSchema).nullable(),
})

const aiCompareOutputSchema = z.object({
    summary: z.string(),
    gaps: z.array(z.object({ segment_id: z.string(), explanation: z.string() })),
    takeaway: z.string(),
})

const judgeTotalsSchema = z.object({
    lamp: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: z.number().int(),
    minbp: z.number().int(),
    pgreat: z.number().int(),
    great: z.number().int(),
    good: z.number().int(),
    bad: z.number().int(),
    poor: z.number().int(),
})

const compareSideSchema = z.object({
    who: z.enum(['me', 'rival']),
    login_id: z.string(),
    score_id: z.string().nullable(),
    played_at: z.number().int().nullable(),
    lamp: clearLampSchema,
    ex_score: z.number().int(),
    random: z.string().nullable(),
    scratch_auto: z.boolean(),
})

export const aiCompareSchema = z.object({
    against: z.enum(AI_COMPARE_TARGETS),
    base: compareSideSchema,
    target: compareSideSchema.nullable(),
    mode: z.enum(AI_COMPARE_MODES),
    reason: z.enum(AI_COMPARE_REASONS).nullable(),
    segments: z.array(
        z.object({
            key: z.string(),
            id: z.string(),
            from_ms: z.number().int(),
            to_ms: z.number().int(),
            chart_notes: z.number().int(),
            ex_diff: z.number().int().nullable(),
            bp_diff: z.number().int().nullable(),
            cumulative_ex_diff: z.number().int().nullable(),
            top_tags: z.array(tagCountSchema),
            peak_nps: z.number().optional(),
            mean_err_ms: z.number().nullable().optional(),
        }),
    ),
    gap_segments: z.array(z.string()),
    totals: z.object({ base: judgeTotalsSchema, target: judgeTotalsSchema }).nullable(),
    rivals: z.array(z.object({ login_id: z.string(), name: z.string(), allows_segments: z.boolean() })),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiCompareOutputSchema).nullable(),
})

/** Whether rivals may see the segment totals of the player. */
export const aiShareSettingSchema = z.object({ rival_segments: z.boolean(), updated_at: z.number().int().nullable() })

export type AiCoach = z.infer<typeof aiCoachSchema>
export type AiCompare = z.infer<typeof aiCompareSchema>
export type AiCompareTarget = { against: (typeof AI_COMPARE_TARGETS)[number]; rival?: string }
export type AiCompareReason = (typeof AI_COMPARE_REASONS)[number]
export type AiShareSetting = z.infer<typeof aiShareSettingSchema>

export const isAiScoreId = (value: string) => SCORE_ID_PATTERN.test(value)
