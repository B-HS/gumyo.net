import { z } from 'zod'
import { aiChartCandidateSchema } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { aiDataNoticeSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'
import { clearLampSchema } from '@entities/rbms/score/score.schema'

export const AI_GOAL_KINDS = ['lamp_count_at_level', 'clear_all_level', 'ex_rate_on_chart', 'weakness_residual', 'density_limit'] as const

export const AI_GOAL_FORM_LIMIT = {
    ACTIVE_MAX: 10,
    COUNT_MAX: 2000,
    EX_RATE_MAX: 100,
    TARGET_RESIDUAL_MIN: -0.2,
    TARGET_RESIDUAL_MAX: 0.05,
    TARGET_NPS_MIN: 4,
    TARGET_NPS_MAX: 40,
} as const

const tableShape = { table: z.string() }
const baselineShape = { baseline: z.number().nullable() }

/** The two goals on the weakness profile keep the value they started from. */
const aiGoalParamsSchema = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('lamp_count_at_level'), ...tableShape, level: z.string(), lamp: clearLampSchema, count: z.number().int() }),
    z.object({ kind: z.literal('clear_all_level'), ...tableShape, level: z.string() }),
    z.object({ kind: z.literal('ex_rate_on_chart'), ...tableShape, md5: z.string(), ex_rate: z.number() }),
    z.object({ kind: z.literal('weakness_residual'), ...tableShape, key: z.string(), target_residual: z.number(), ...baselineShape }),
    z.object({ kind: z.literal('density_limit'), ...tableShape, target_nps: z.number(), ...baselineShape }),
])

const aiGoalProgressSchema = z.object({
    label: z.string(),
    target: z.number(),
    achieved: z.number(),
    done: z.boolean(),
    remaining: z.number().int(),
    recent_updates: z.number().int(),
    current: z.number().nullable().optional(),
    ratio: z.number().nullable().optional(),
})

export const aiGoalSchema = z.object({
    id: z.string(),
    params: aiGoalParamsSchema,
    created_at: z.number().int(),
    progress: aiGoalProgressSchema.nullable(),
})

const aiGoalPlanOutputSchema = z.object({
    summary: z.string(),
    steps: z.array(z.object({ week_index: z.number().int(), focus: z.string(), chart_md5s: z.array(z.string()), check_key: z.string() })),
})

export const aiGoalPlanSchema = z.object({
    goal: aiGoalSchema,
    remaining: z.array(aiChartCandidateSchema),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiGoalPlanOutputSchema).nullable(),
})

type OmitBaseline<Params> = Params extends unknown ? Omit<Params, 'baseline'> : never

export type AiGoalKind = (typeof AI_GOAL_KINDS)[number]
export type AiGoalParams = z.infer<typeof aiGoalParamsSchema>
export type AiGoalInput = OmitBaseline<AiGoalParams>
export type AiGoalProgress = z.infer<typeof aiGoalProgressSchema>
export type AiGoal = z.infer<typeof aiGoalSchema>
export type AiGoalPlan = z.infer<typeof aiGoalPlanSchema>
