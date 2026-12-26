import { z } from 'zod'
import { AI_GAUGE_NAMES, AI_OPTION_NAMES } from '@entities/rbms/ai-play/ai-play-names.constant'
import { aiTagResidualSchema } from '@entities/rbms/ai-report/ai-report.schema'
import { AI_EVIDENCE_GRADES, aiDataNoticeSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'

const aiGaugeAdviceOutputSchema = z.object({
    summary: z.string(),
    gauge_advice: z.array(z.object({ gauge: z.enum(AI_GAUGE_NAMES), reasoning: z.string() })),
    option_advice: z.array(z.object({ option: z.enum(AI_OPTION_NAMES), reasoning: z.string() })),
})

export const aiGaugeAdviceSchema = z.object({
    plays: z.object({ analyzed: z.number().int(), stale: z.number().int(), failed: z.number().int(), unknown_runs: z.number().int() }),
    gauges: z.array(z.object({ key: z.string(), gauge: z.enum(AI_GAUGE_NAMES), plays: z.number().int(), cleared: z.number().int() })),
    rescues: z.array(
        z.object({
            key: z.string(),
            level: z.string(),
            played: z.enum(AI_GAUGE_NAMES),
            failed: z.number().int(),
            rescued_by: z.array(z.object({ gauge: z.enum(AI_GAUGE_NAMES), plays: z.number().int() })),
        }),
    ),
    options: z.array(
        z.object({
            key: z.string(),
            option: z.enum(AI_OPTION_NAMES),
            plays: z.number().int(),
            ex_ratio: z.number().nullable(),
            tags: z.array(aiTagResidualSchema.pick({ tag: true, residual: true, grade: true, notes: true })),
        }),
    ),
    score_rows: z.array(z.object({ gauge: z.enum(AI_GAUGE_NAMES), plays: z.number().int(), cleared: z.number().int() })),
    drop_contexts: z
        .object({
            drop_mean_nps: z.number().nullable(),
            overall_mean_nps: z.number().nullable(),
            tags: z.array(z.object({ key: z.string(), lift: z.number().nullable(), notes: z.number().int(), evidence: z.enum(AI_EVIDENCE_GRADES) })),
        })
        .optional(),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiGaugeAdviceOutputSchema).nullable(),
})

export type AiGaugeAdvice = z.infer<typeof aiGaugeAdviceSchema>
