import 'server-only'
import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAI } from '@ai-sdk/openai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { APICallError, generateText } from 'ai'
import { z } from 'zod'
import type { AiJobErrorCode, AiModel, AiTokenUsage } from '@entities/trip/ai/ai.type'
import { AI_JOB_ERROR_MESSAGE } from '@entities/trip/ai/ai.validate'
import { ApiError, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { AI_MAX_MODEL_LENGTH, AI_REASONING_EFFORTS, type AiProvider, type AiReasoningEffort } from '@shared/trip/constants/ai'
import { getEnv } from '@shared/trip/server/env'

const GENERATE_TIMEOUT_MS = 300_000
const LIST_TIMEOUT_MS = 15_000
const MAX_OUTPUT_TOKENS = 4096
const ANTHROPIC_PAGE_SIZE = 1000
const ANTHROPIC_VERSION = '2023-06-01'
const OPENAI_MODELS_URL = 'https://api.openai.com/v1/models'
const ANTHROPIC_MODELS_URL = 'https://api.anthropic.com/v1/models'
const OLLAMA_MODELS_URL = 'https://ollama.com/api/tags'
const OLLAMA_BASE_URL = 'https://ollama.com/v1'
const TIMEOUT_ERROR_NAME = 'TimeoutError'
const OPENAI_REASONING_PATTERN = /^(o[134]|gpt-5)/i
const ANTHROPIC_REASONING_PATTERN = /claude-(?:3-7|[4-9])|claude-(?:opus|sonnet|haiku)-[4-9]/i

const MOCK_MODEL = { answer: 'mock-model', proposal: 'mock-proposal', failure: 'mock-failure' } as const
const MOCK_ECHO_LENGTH = 120
const MOCK_PROPOSAL_START = '{"changes"'

const REJECTED_STATUSES: readonly number[] = [HTTP_STATUS.UNAUTHORIZED, HTTP_STATUS.FORBIDDEN]
const REFUSED_INPUT_STATUSES: readonly number[] = [HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.PAYLOAD_TOO_LARGE, HTTP_STATUS.UNPROCESSABLE_ENTITY]

const STATUS_BY_CODE: Partial<Record<AiJobErrorCode, number>> = {
    AI_KEY_REQUIRED: HTTP_STATUS.FORBIDDEN,
    AI_KEY_REJECTED: HTTP_STATUS.FORBIDDEN,
    AI_MODEL_NOT_FOUND: HTTP_STATUS.BAD_REQUEST,
    AI_PROVIDER_UNAVAILABLE: HTTP_STATUS.SERVICE_UNAVAILABLE,
    AI_PROVIDER_TIMEOUT: HTTP_STATUS.SERVICE_UNAVAILABLE,
}

const openAiModelsSchema = z.object({ data: z.array(z.object({ id: z.string() })) })

const supportSchema = z.object({ supported: z.boolean() })
const anthropicModelsSchema = z.object({
    data: z.array(
        z.object({
            id: z.string(),
            display_name: z.string().optional(),
            capabilities: z
                .object({ effort: supportSchema.extend({ low: supportSchema, medium: supportSchema, high: supportSchema }) })
                .nullish()
                .catch(null),
        }),
    ),
    has_more: z.boolean().default(false),
    last_id: z.string().nullish(),
})
type AnthropicModel = z.infer<typeof anthropicModelsSchema>['data'][number]

const ollamaModelsSchema = z.object({ models: z.array(z.object({ name: z.string() })) })

type GenerateRequest = { provider: AiProvider; apiKey: string; model: string; prompt: string; reasoningEffort: AiReasoningEffort | null }
export type ProviderAnswer = AiTokenUsage & { text: string }

export const createAiError = (code: AiJobErrorCode) => new ApiError(code, AI_JOB_ERROR_MESSAGE[code], { status: STATUS_BY_CODE[code] })

const toCodeByStatus = (status: number | undefined): AiJobErrorCode => {
    if (status === undefined) return 'AI_PROVIDER_UNAVAILABLE'
    if (REJECTED_STATUSES.includes(status)) return 'AI_KEY_REJECTED'
    if (status === HTTP_STATUS.NOT_FOUND) return 'AI_MODEL_NOT_FOUND'
    return REFUSED_INPUT_STATUSES.includes(status) ? 'AI_JOB_FAILED' : 'AI_PROVIDER_UNAVAILABLE'
}

/** Providers repeat parts of the key and of the prompt in their messages, so only the name and the status reach the log. */
const toProviderError = (provider: AiProvider, error: unknown) => {
    if (isApiError(error)) return error
    const name = error instanceof Error ? error.name : 'UnknownError'
    const status = APICallError.isInstance(error) ? error.statusCode : undefined
    console.error(`[trip-ai] ${provider} 요청 실패`, { name, status })
    return createAiError(name === TIMEOUT_ERROR_NAME ? 'AI_PROVIDER_TIMEOUT' : toCodeByStatus(status))
}

const fetchModels = async <Schema extends z.ZodType>(provider: AiProvider, url: string, headers: Record<string, string>, schema: Schema) => {
    const response = await fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(LIST_TIMEOUT_MS) })
    if (response.ok) return schema.parse(await response.json())
    await response.body?.cancel()
    console.error(`[trip-ai] ${provider} 모델 조회 실패`, response.status)
    throw createAiError(REJECTED_STATUSES.includes(response.status) ? 'AI_KEY_REJECTED' : 'AI_PROVIDER_UNAVAILABLE')
}

const listOpenAiModels = async (apiKey: string): Promise<AiModel[]> => {
    const { data } = await fetchModels('openai', OPENAI_MODELS_URL, { Authorization: `Bearer ${apiKey}` }, openAiModelsSchema)
    return data.map(({ id }) => ({
        id,
        displayName: id,
        provider: 'openai',
        reasoningEfforts: OPENAI_REASONING_PATTERN.test(id) ? [...AI_REASONING_EFFORTS] : [],
    }))
}

const getAnthropicEfforts = ({ id, capabilities }: AnthropicModel) => {
    if (!capabilities) return ANTHROPIC_REASONING_PATTERN.test(id) ? [...AI_REASONING_EFFORTS] : []
    const { effort } = capabilities
    return effort.supported ? AI_REASONING_EFFORTS.filter((level) => effort[level].supported) : []
}

const listAnthropicModels = async (apiKey: string, afterId?: string): Promise<AiModel[]> => {
    const query = new URLSearchParams({ limit: String(ANTHROPIC_PAGE_SIZE), ...(afterId === undefined ? {} : { after_id: afterId }) })
    const headers = { 'x-api-key': apiKey, 'anthropic-version': ANTHROPIC_VERSION }
    const page = await fetchModels('anthropic', `${ANTHROPIC_MODELS_URL}?${query}`, headers, anthropicModelsSchema)
    const models = page.data.map((model) => ({
        id: model.id,
        displayName: model.display_name ?? model.id,
        provider: 'anthropic' as const,
        reasoningEfforts: getAnthropicEfforts(model),
    }))
    const hasNextPage = page.has_more && page.last_id && page.last_id !== afterId
    return hasNextPage && page.last_id ? [...models, ...(await listAnthropicModels(apiKey, page.last_id))] : models
}

const listOllamaModels = async (apiKey: string): Promise<AiModel[]> => {
    const { models } = await fetchModels('ollama', OLLAMA_MODELS_URL, { Authorization: `Bearer ${apiKey}` }, ollamaModelsSchema)
    return models.map(({ name }) => ({ id: name, displayName: name, provider: 'ollama', reasoningEfforts: [] }))
}

const LIST_MODELS = { openai: listOpenAiModels, anthropic: listAnthropicModels, ollama: listOllamaModels } as const

export const listProviderModels = async (provider: AiProvider, apiKey: string): Promise<AiModel[]> => {
    if (getEnv().AI_PROVIDER_MOCK) return Object.values(MOCK_MODEL).map((id) => ({ id, displayName: id, provider, reasoningEfforts: [] }))
    try {
        const models = await LIST_MODELS[provider](apiKey)
        return models.filter(({ id }) => id !== '' && id.length <= AI_MAX_MODEL_LENGTH)
    } catch (error) {
        throw toProviderError(provider, error)
    }
}

const createLanguageModel = ({ provider, apiKey, model }: GenerateRequest) => {
    if (provider === 'openai') return createOpenAI({ apiKey })(model)
    if (provider === 'anthropic') return createAnthropic({ apiKey })(model)
    return createOpenAICompatible({ name: 'ollama', apiKey, baseURL: OLLAMA_BASE_URL, includeUsage: true }).chatModel(model)
}

const createProviderOptions = ({ provider, reasoningEffort }: GenerateRequest) => {
    if (reasoningEffort === null) return undefined
    if (provider === 'openai') return { openai: { reasoningEffort } }
    return provider === 'anthropic' ? { anthropic: { effort: reasoningEffort } } : undefined
}

const generateMockAnswer = ({ model, prompt }: GenerateRequest): ProviderAnswer => {
    if (model === MOCK_MODEL.failure) throw createAiError('AI_PROVIDER_UNAVAILABLE')
    const proposalStart = prompt.lastIndexOf(MOCK_PROPOSAL_START)
    const text =
        model === MOCK_MODEL.proposal && proposalStart >= 0 ? prompt.slice(proposalStart) : `Mock response: ${prompt.slice(-MOCK_ECHO_LENGTH)}`
    return { text, inputTokens: 0, outputTokens: 0 }
}

/**
 * Asks the provider once, with no retry, and gives up after five minutes. Every failure leaves as an `ApiError` whose code is one of `AI_JOB_ERROR_MESSAGE`.
 * The text can be empty when the model used up its tokens. Those tokens are paid for, so record the usage before rejecting the answer.
 */
export const generateProviderText = async (request: GenerateRequest): Promise<ProviderAnswer> => {
    if (getEnv().AI_PROVIDER_MOCK) return generateMockAnswer(request)
    try {
        const { text, usage } = await generateText({
            model: createLanguageModel(request),
            prompt: request.prompt,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            maxRetries: 0,
            abortSignal: AbortSignal.timeout(GENERATE_TIMEOUT_MS),
            providerOptions: createProviderOptions(request),
        })
        return { text, inputTokens: usage.inputTokens ?? 0, outputTokens: usage.outputTokens ?? 0 }
    } catch (error) {
        throw toProviderError(request.provider, error)
    }
}
