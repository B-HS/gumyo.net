import { z } from 'zod'
import { aiDataNoticeSchema, aiInsightSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'
import { assistGradeSchema, clearLampSchema } from '@entities/rbms/score/score.schema'

const aiWeeklyOutputSchema = z.object({
    headline: z.string(),
    highlights: z.array(aiInsightSchema),
    next_week: z.string(),
})

const weeklyChartChangeSchema = z.object({
    key: z.string(),
    title: z.string(),
    level: z.string().nullable(),
    from_lamp: clearLampSchema,
    from_assist_grade: assistGradeSchema,
    to_lamp: clearLampSchema,
    to_assist_grade: assistGradeSchema,
    from_ex_rate: z.number().nullable(),
    to_ex_rate: z.number().nullable(),
    scratch_auto: z.boolean(),
})

const weeklyTotalsSchema = z.object({
    plays: z.number().int(),
    charts: z.number().int(),
    active_days: z.number().int(),
    first_plays: z.number().int(),
    lamp_ups: z.number().int(),
    new_clears: z.number().int(),
    ex_ups: z.number().int(),
    fast: z.number().int(),
    slow: z.number().int(),
    fast_share: z.number().nullable(),
    mean_offset_ms: z.number().nullable(),
})

export const aiWeeklySchema = z.object({
    week: z.object({ start: z.string(), end: z.string(), in_progress: z.boolean() }),
    totals: weeklyTotalsSchema,
    previous: weeklyTotalsSchema,
    lamp_changes: z.array(weeklyChartChangeSchema),
    ex_changes: z.array(weeklyChartChangeSchema),
    levels: z.array(z.object({ key: z.string(), level: z.string(), lamp_ups: z.number().int(), plays: z.number().int() })),
    training: z.object({ created: z.number().int(), plays: z.number().int(), charts: z.number().int() }).optional(),
    focus: z
        .array(
            z.object({
                key: z.string(),
                kind: z.string(),
                unit: z.string(),
                profile_value: z.number().nullable(),
                value: z.number().nullable(),
                previous: z.number().nullable(),
                plays: z.number().int(),
                previous_plays: z.number().int(),
            }),
        )
        .optional(),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiWeeklyOutputSchema).nullable(),
})

export type AiWeekly = z.infer<typeof aiWeeklySchema>
