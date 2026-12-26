import { z } from 'zod'
import { aiDataNoticeSchema, createAiInterpretationSchema } from '@entities/rbms/ai/ai.schema'
import { assistGradeSchema, clearLampSchema } from '@entities/rbms/score/score.schema'

export const AI_PRACTICE_FORM_LIMIT = { NAME_PREFIX: 'AI 연습 · ', NAME_SUFFIX_MAX: 40 } as const

export const aiChartCandidateSchema = z.object({
    key: z.string(),
    md5: z.string(),
    title: z.string(),
    artist: z.string(),
    level: z.string(),
    lamp: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_rate: z.number().nullable(),
    bp: z.number().int().nullable(),
    tags: z.array(z.object({ tag: z.string(), ratio: z.number() })),
})

const AI_RECOMMEND_KINDS = ['failed', 'unplayed', 'lamp_up'] as const

export const aiLevelProgressSchema = z.object({
    key: z.string(),
    level: z.string(),
    charts: z.number().int(),
    played: z.number().int(),
    cleared: z.number().int(),
    hard_or_better: z.number().int(),
    clear_rate: z.number(),
})

const aiRecommendOutputSchema = z.object({
    summary: z.string(),
    picks: z.array(z.object({ md5: z.string(), reason: z.string(), focus_key: z.string() })),
})

export const aiRecommendViewSchema = z.object({
    table: z.object({ id: z.string(), name: z.string(), symbol: z.string() }),
    frontier: aiLevelProgressSchema.nullable(),
    levels: z.array(aiLevelProgressSchema),
    candidates: z.array(
        aiChartCandidateSchema.extend({ kind: z.enum(AI_RECOMMEND_KINDS), score: z.number(), focus_keys: z.array(z.string()).optional() }),
    ),
    pattern_coverage: z.object({ with_features: z.number().int(), candidates: z.number().int(), stale_features: z.number().int() }),
    profile_keys: z.array(z.string()).optional(),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiRecommendOutputSchema).nullable(),
})

const AI_PRACTICE_SOURCES = ['recommend', 'tag', 'goal', 'weakness'] as const

const aiPracticeFolderOutputSchema = z.object({
    name_suffix: z.string(),
    description: z.string(),
    items: z.array(z.object({ md5: z.string(), memo: z.string() })),
})

export const aiPracticeFolderViewSchema = z.object({
    source: z.enum(AI_PRACTICE_SOURCES),
    table_id: z.string(),
    tag: z.string().nullable(),
    goal_id: z.string().nullable(),
    focus_key: z.string().nullable().optional(),
    candidates: z.array(aiChartCandidateSchema),
    folders: z.object({ used: z.number().int(), limit: z.number().int(), can_create: z.boolean() }),
    notice: aiDataNoticeSchema,
    ai: createAiInterpretationSchema(aiPracticeFolderOutputSchema).nullable(),
})

export const aiPracticeFolderResultSchema = z.object({
    outcome: z.enum(['created', 'updated']),
    folder_id: z.string(),
    name: z.string(),
    item_count: z.number().int(),
})

export type AiChartCandidate = z.infer<typeof aiChartCandidateSchema>
export type AiLevelProgress = z.infer<typeof aiLevelProgressSchema>
export type AiRecommend = z.infer<typeof aiRecommendViewSchema>
export type AiPracticeFolder = z.infer<typeof aiPracticeFolderViewSchema>
export type AiPracticeFolderResult = z.infer<typeof aiPracticeFolderResultSchema>
export type AiPracticeSource = {
    source: (typeof AI_PRACTICE_SOURCES)[number]
    table?: string
    tag?: string
    goal_id?: string
    focus_key?: string
}
export type AiPracticeFolderInput = AiPracticeSource & {
    name_suffix: string
    description: string
    items: { md5: string; memo: string }[]
}
