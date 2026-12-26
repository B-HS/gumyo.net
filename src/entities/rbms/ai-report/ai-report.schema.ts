import { z } from 'zod'
import { aiLevelProgressSchema } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { AI_EVIDENCE_GRADES, aiDataNoticeSchema, aiInsightSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'

const evidenceSchema = z.enum(AI_EVIDENCE_GRADES)

const aiReportOutputSchema = z.object({
    headline: z.string(),
    strengths: z.array(aiInsightSchema),
    weaknesses: z.array(aiInsightSchema),
    habits: z.array(aiInsightSchema),
    practice_focus: z.array(z.object({ key: z.string(), action: z.string() })),
    caveats: z.array(z.string()),
})

export const aiTagResidualSchema = z.object({
    key: z.string(),
    tag: z.string(),
    notes: z.number().int(),
    plays: z.number().int(),
    auto_plays: z.number().int(),
    ex_ratio: z.number(),
    residual: z.number(),
    grade: evidenceSchema,
    leaning: z.enum(['weakness', 'strength']).nullable(),
})

const accuracyRowSchema = z.object({ key: z.string(), name: z.string(), notes: z.number().int(), ex_ratio: z.number().nullable() })

export const aiReportSchema = z.object({
    plays: z.object({
        analyzed: z.number().int(),
        measured: z.number().int(),
        stale: z.number().int(),
        failed: z.number().int(),
        from: z.number().int().nullable(),
        to: z.number().int().nullable(),
    }),
    tags: z.array(aiTagResidualSchema),
    lanes: z.array(accuracyRowSchema.extend({ fast_share: z.number().nullable() })),
    density: z.array(accuracyRowSchema),
    fatigue: z.object({ key: z.string(), plays: z.number().int(), mean_delta: z.number().nullable() }),
    timing: z.object({ key: z.string(), notes: z.number().int(), mean_ms: z.number().nullable() }),
    options: z.array(z.object({ key: z.string(), option: z.string(), plays: z.number().int(), share: z.number() })),
    preferred: z.array(z.object({ key: z.string(), tag: z.string(), repeat_share: z.number(), all_share: z.number(), diff: z.number() })),
    lamps: z.object({ table: z.object({ id: z.string(), name: z.string(), symbol: z.string() }), levels: z.array(aiLevelProgressSchema) }).nullable(),
    score_rows: z.object({ plays: z.number().int(), fast: z.number().int(), slow: z.number().int() }),
    profile_keys: z.array(z.string()).optional(),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiReportOutputSchema).nullable(),
})

export type AiReport = z.infer<typeof aiReportSchema>
export type AiTagResidual = z.infer<typeof aiTagResidualSchema>
