import { z } from 'zod'
import { AI_EVIDENCE_GRADES, aiDataNoticeSchema, aiInsightSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'

export const AI_OFFSET_DIRECTIONS = ['earlier', 'later', 'keep'] as const

export const AI_GREEN_DIRECTIONS = ['faster', 'slower', 'keep'] as const

const aiJudgeHabitOutputSchema = z.object({
    summary: z.string(),
    offset_direction: z.enum(AI_OFFSET_DIRECTIONS),
    offset_reasoning: z.string(),
    green_direction: z.enum(AI_GREEN_DIRECTIONS),
    green_reasoning: z.string(),
    notes: z.array(aiInsightSchema),
})

const greenEdgeSchema = z.object({ green: z.number().int(), lane_ms: z.number().int() })

const greenNumberSchema = greenEdgeSchema.extend({ is_estimated: z.boolean() })

export const aiJudgeHabitSchema = z.object({
    plays: z.number().int(),
    from: z.number().int().nullable(),
    to: z.number().int().nullable(),
    fast_slow: z.object({
        fast: z.number().int(),
        slow: z.number().int(),
        fast_share: z.number().nullable(),
        grade: z.enum(AI_EVIDENCE_GRADES),
        leaning: z.enum(['fast', 'slow']).nullable(),
        by_grade: z.array(z.object({ grade: z.enum(['great', 'good', 'bad']), early: z.number().int(), late: z.number().int() })),
    }),
    offset: z.object({
        plays: z.number().int(),
        notes: z.number().int(),
        mean_offset_ms: z.number().nullable(),
        grade: z.enum(AI_EVIDENCE_GRADES),
        direction: z.enum(AI_OFFSET_DIRECTIONS),
        suggested_shift_ms: z.number().int().nullable(),
        auto_adjust_plays: z.number().int(),
        source: z.enum(['trace', 'score']),
    }),
    trace_timing: z.object({
        plays: z.number().int(),
        notes: z.number().int(),
        mean_ms: z.number().nullable(),
        ci_low_ms: z.number().nullable(),
        ci_high_ms: z.number().nullable(),
        grade: z.enum(AI_EVIDENCE_GRADES),
        lanes: z.array(z.object({ key: z.string(), lane: z.string(), notes: z.number().int(), mean_ms: z.number(), deviation_ms: z.number() })),
    }),
    avgjudge: z.object({
        plays: z.number().int(),
        older_ms: z.number().nullable(),
        newer_ms: z.number().nullable(),
        change_ms: z.number().nullable(),
        grade: z.enum(AI_EVIDENCE_GRADES),
    }),
    green: z.object({
        plays: z.number().int(),
        latest: greenNumberSchema.nullable(),
        median: greenNumberSchema.nullable(),
        constant_plays: z.number().int(),
        buckets: z.array(
            z.object({
                key: z.string(),
                from: greenEdgeSchema,
                to: greenEdgeSchema,
                plays: z.number().int(),
                fast_share: z.number().nullable(),
                ex_rate: z.number().nullable(),
            }),
        ),
    }),
    tag_timing: z
        .array(
            z.object({
                key: z.string(),
                tag: z.string(),
                notes: z.number().int(),
                deviation_ms: z.number().nullable(),
                mean_ms: z.number(),
                sd_ms: z.number(),
                fast_share: z.number(),
            }),
        )
        .optional(),
    hand_timing: z
        .array(
            z.object({
                key: z.string(),
                hand: z.string(),
                notes: z.number().int(),
                mean_ms: z.number(),
                sd_ms: z.number(),
                fast_share: z.number(),
            }),
        )
        .optional(),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiJudgeHabitOutputSchema).nullable(),
})

export type AiJudgeHabit = z.infer<typeof aiJudgeHabitSchema>
export type AiOffsetDirection = (typeof AI_OFFSET_DIRECTIONS)[number]
export type AiGreenDirection = (typeof AI_GREEN_DIRECTIONS)[number]
