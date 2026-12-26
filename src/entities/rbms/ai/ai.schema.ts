import { z } from 'zod'
import { isApiError } from '@shared/api/api-error'

export const AI_PROVIDERS = ['anthropic', 'openai', 'ollama'] as const

export const AI_PROVIDER_LABEL = {
    anthropic: 'Anthropic (Claude)',
    openai: 'OpenAI',
    ollama: 'Ollama Cloud',
} as const satisfies Record<AiProvider, string>

const AI_FAILURE_KIND = {
    INVALID_KEY: 'invalid_key',
    FORBIDDEN: 'forbidden',
    MODEL_UNAVAILABLE: 'model_unavailable',
    QUOTA: 'quota',
    RATE_LIMITED: 'rate_limited',
    UNAVAILABLE: 'unavailable',
    REFUSED: 'refused',
    TRUNCATED: 'truncated',
    INVALID_OUTPUT: 'invalid_output',
    BAD_REQUEST: 'bad_request',
} as const

const AI_INSIGHT_TONES = ['strength', 'weakness', 'neutral'] as const

export const AI_EVIDENCE_GRADES = ['strong', 'uncertain', 'insufficient'] as const

export const AI_FORM_LIMIT = {
    API_KEY_MIN_LENGTH: 8,
    API_KEY_MAX_LENGTH: 512,
    DAILY_CALLS_MAX: 1000,
    CONCURRENT_RUNS_MAX: 5,
    MONTHLY_TOKEN_LIMIT_MAX: 1_000_000_000_000,
    MODEL_MAX_LENGTH: 128,
} as const

export const AI_DATA_NEEDS = [
    'table_records',
    'candidates',
    'chart_patterns',
    'goal_reached',
    'remaining_charts',
    'table',
    'week_plays',
    'recent_plays',
    'traced_plays',
    'play_trace',
    'play_metrics',
    'comparable_play',
    'weakness_profile',
] as const

const AI_SETTINGS_ERROR_CODES = ['AI_CREDENTIAL_NOT_FOUND', 'AI_CREDENTIAL_INVALID', 'AI_PROVIDER_FORBIDDEN', 'AI_MODEL_UNAVAILABLE']
const MODEL_NOT_SELECTED_REASON = 'model_not_selected'
const NOT_ENOUGH_DATA_CODE = 'AI_NOT_ENOUGH_DATA'
const UNNAMED_DATA_NEED = 'unnamed'

export const aiProviderSchema = z.enum(AI_PROVIDERS)

export const aiCredentialSchema = z.object({
    provider: aiProviderSchema,
    key_hint: z.string(),
    model: z.string().nullable(),
    created_at: z.number().int(),
    last_validated_at: z.number().int().nullable(),
    last_error_kind: z.enum(AI_FAILURE_KIND).nullable(),
})

export const aiModelSchema = z.object({
    id: z.string(),
    label: z.string(),
    structured: z.boolean().nullable(),
})

const aiTokenTotalsSchema = z.object({
    calls: z.number().int(),
    input_tokens: z.number().int(),
    output_tokens: z.number().int(),
    cached_input_tokens: z.number().int(),
})

export const aiOperatorLimitsSchema = z.object({
    daily_calls: z.number().int(),
    concurrent_runs: z.number().int(),
    default_monthly_token_limit: z.number().int().nullable(),
    updated_at: z.number().int().nullable(),
})

export const aiUserSettingSchema = z.object({
    monthly_token_limit: z.number().int().nullable(),
    default_provider: aiProviderSchema.nullable(),
    updated_at: z.number().int().nullable(),
})

export const aiUsageSummarySchema = z.object({
    day: z.string(),
    month: z.string(),
    today: aiTokenTotalsSchema,
    this_month: aiTokenTotalsSchema,
    limits: z.object({
        daily_calls: z.number().int(),
        concurrent_runs: z.number().int(),
        monthly_token_limit: z.number().int().nullable(),
    }),
})

/** Tokens of one AI answer. `inputTokens` includes the cached part. */
export const aiUsageSchema = z.object({
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    cachedInputTokens: z.number().int().nonnegative(),
})

export const aiInsightSchema = z.object({
    key: z.string(),
    title: z.string(),
    body: z.string(),
    tone: z.enum(AI_INSIGHT_TONES),
})

const aiInterpretationMetaSchema = z.object({
    cached: z.boolean(),
    is_current: z.boolean(),
    provider: aiProviderSchema,
    model: z.string(),
    usage: aiUsageSchema,
    created_at: z.number().int(),
})

/** A stored AI answer. `is_current` is `false` once the records, the prompt or the model it was made from changed. */
export const createAiInterpretationSchema = <Output extends z.ZodType>(output: Output) => aiInterpretationMetaSchema.extend({ output })

/** What a feature still needs before it calls the AI. It shows numbers only until then. */
export const aiDataNoticeSchema = z.object({ need: z.string() }).nullable()

export type AiProvider = (typeof AI_PROVIDERS)[number]
export type AiEvidenceGrade = (typeof AI_EVIDENCE_GRADES)[number]
type AiDataNeed = (typeof AI_DATA_NEEDS)[number]
export type AiCredential = z.infer<typeof aiCredentialSchema>
export type AiModel = z.infer<typeof aiModelSchema>
export type AiUsageSummary = z.infer<typeof aiUsageSummarySchema>
export type AiOperatorLimits = z.infer<typeof aiOperatorLimitsSchema>
export type AiOperatorLimitsInput = Omit<AiOperatorLimits, 'updated_at'>
export type AiUserSetting = z.infer<typeof aiUserSettingSchema>
export type AiUserSettingInput = Omit<AiUserSetting, 'updated_at'>
export type AiInsight = z.infer<typeof aiInsightSchema>
export type AiInterpretationMeta = z.infer<typeof aiInterpretationMetaSchema>

export const isAiDataNeed = (need: string): need is AiDataNeed => AI_DATA_NEEDS.some((known) => known === need)

/** Picks the key that AI features run with, by the rule of the server: the chosen provider, or else the key that was registered first. */
export const selectActiveAiCredential = (credentials: readonly AiCredential[], defaultProvider: AiProvider | null) =>
    credentials.find(({ provider }) => provider === defaultProvider) ??
    credentials.toSorted((left, right) => left.created_at - right.created_at)[0] ??
    null

const readDetail = (error: unknown, name: string) => (isApiError(error) ? error.details?.[name] : undefined)

/** The data that an AI call lacked, or `null` for any other failure. The hub does not name it, and `AiDataNotice` shows a general text then. */
export const getAiDataNeed = (error: unknown) => {
    if (!isApiError(error) || error.code !== NOT_ENOUGH_DATA_CODE) return null
    const need = readDetail(error, 'need')
    return typeof need === 'string' ? need : UNNAMED_DATA_NEED
}

/**
 * Reads what a panel shows for a failed AI call: how long the provider asked to wait, and whether the way out is in the AI settings.
 * The sentence comes from `useApiErrorMessage`.
 */
export const readAiFailure = (error: unknown) => {
    const retryAfter = readDetail(error, 'retry_after_seconds')
    return {
        retryAfterSeconds: typeof retryAfter === 'number' && retryAfter > 0 ? retryAfter : null,
        needsSettings:
            isApiError(error) && (AI_SETTINGS_ERROR_CODES.includes(error.code) || readDetail(error, 'reason') === MODEL_NOT_SELECTED_REASON),
    }
}
