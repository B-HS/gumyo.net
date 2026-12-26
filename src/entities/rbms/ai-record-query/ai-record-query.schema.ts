import { z } from 'zod'
import { aiProviderSchema, aiUsageSchema } from '@entities/rbms/ai/ai.schema'
import { assistGradeSchema, clearLampSchema, gaugeTypeSchema } from '@entities/rbms/score/score.schema'

export const AI_RECORD_QUERY_FIELDS = [
    'level',
    'lamp',
    'ex_rate',
    'bp',
    'played_at',
    'random',
    'gauge',
    'scratch_auto',
    'title',
    'table',
    'tag',
    'training',
] as const

export const AI_RECORD_QUERY_OPS = ['eq', 'ne', 'gte', 'lte', 'in', 'contains'] as const

export const AI_RECORD_QUERY_SORT_FIELDS = ['played_at', 'ex_rate', 'bp', 'level', 'lamp'] as const

export const AI_RECORD_QUERY_SORT_DIRS = ['asc', 'desc'] as const

const AI_RECORD_QUERY_SOURCES = ['scores', 'table'] as const

const AI_RECORD_QUERY_ISSUE_REASONS = ['op_not_allowed', 'value_invalid', 'too_many_filters'] as const

/** The comparisons that the server takes for each field. */
export const AI_RECORD_QUERY_FIELD_OPS = {
    level: ['eq', 'ne', 'in', 'gte', 'lte'],
    lamp: ['eq', 'ne', 'in', 'gte', 'lte'],
    ex_rate: ['gte', 'lte'],
    bp: ['eq', 'gte', 'lte'],
    played_at: ['gte', 'lte'],
    random: ['eq', 'ne', 'in'],
    gauge: ['eq', 'ne', 'in'],
    scratch_auto: ['eq'],
    title: ['contains'],
    table: ['eq'],
    tag: ['eq', 'in'],
    training: ['eq'],
} as const satisfies Record<AiRecordQueryField, readonly AiRecordQueryOp[]>

export const AI_RECORD_QUERY_FORM_LIMIT = {
    QUESTION_MAX_CHARS: 200,
    MAX_FILTERS: 8,
    ROWS_MIN: 1,
    ROWS_MAX: 100,
} as const

const aiRecordQueryFilterSchema = z.object({
    field: z.enum(AI_RECORD_QUERY_FIELDS),
    op: z.enum(AI_RECORD_QUERY_OPS),
    value: z.string(),
})

const aiRecordQueryPlanSchema = z.object({
    filters: z.array(aiRecordQueryFilterSchema),
    sort_field: z.enum(AI_RECORD_QUERY_SORT_FIELDS),
    sort_dir: z.enum(AI_RECORD_QUERY_SORT_DIRS),
    limit: z.number().int(),
})

const aiRecordQueryIssueSchema = z.object({
    index: z.number().int(),
    reason: z.enum(AI_RECORD_QUERY_ISSUE_REASONS),
})

const aiRecordQueryRowSchema = z.object({
    score_id: z.string().nullable(),
    chart_sha256: z.string().nullable(),
    chart_md5: z.string().nullable(),
    title: z.string(),
    artist: z.string(),
    table_level: z.string().nullable(),
    lamp: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: z.number().int().nullable(),
    ex_rate: z.number().nullable(),
    bp: z.number().int().nullable(),
    played_at: z.number().int().nullable(),
    random: z.string().nullable(),
    gauge: gaugeTypeSchema.nullable(),
    scratch_auto: z.boolean().nullable(),
})

export const aiRecordQueryAnswerSchema = z.object({
    plan: aiRecordQueryPlanSchema.extend({ explanation: z.string().nullable() }),
    issues: z.array(aiRecordQueryIssueSchema),
    result: z.object({ source: z.enum(AI_RECORD_QUERY_SOURCES), rows: z.array(aiRecordQueryRowSchema) }).nullable(),
    ai: z
        .object({
            cached: z.boolean(),
            provider: aiProviderSchema,
            model: z.string(),
            usage: aiUsageSchema,
            created_at: z.number().int(),
        })
        .nullable(),
})

export type AiRecordQueryField = (typeof AI_RECORD_QUERY_FIELDS)[number]
export type AiRecordQueryOp = (typeof AI_RECORD_QUERY_OPS)[number]
export type AiRecordQueryFilter = z.infer<typeof aiRecordQueryFilterSchema>
export type AiRecordQueryIssue = z.infer<typeof aiRecordQueryIssueSchema>
export type AiRecordQueryRow = z.infer<typeof aiRecordQueryRowSchema>
/** The conditions that the player can edit and run again without the AI. */
export type AiRecordQueryPlan = z.infer<typeof aiRecordQueryPlanSchema>
export type AiRecordQueryAnswer = z.infer<typeof aiRecordQueryAnswerSchema>
