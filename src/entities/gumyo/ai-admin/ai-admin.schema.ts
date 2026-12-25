import { z } from 'zod'
import { AI_CONNECTION_STATUSES, AI_PROVIDER_NAMES, aiProviderNameSchema, aiProviderSchema } from '@entities/ai/ai.type'
import { countSchema } from '@shared/api/api-envelope'
import { booleanParam, createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const AI_PROMPT_STAGES = ['system', 'context', 'user', 'assistant'] as const

const aiPromptStageSchema = z.enum(AI_PROMPT_STAGES)

export type AiPromptStage = z.infer<typeof aiPromptStageSchema>

const ownerShape = { userId: z.string(), userEmail: z.string() }

/** A connection of any user. The hub leaves its credentials out. */
export const aiConnectionSchema = aiProviderSchema.extend(ownerShape)

export type AiConnection = z.infer<typeof aiConnectionSchema>

/** A conversation without what was said in it. */
export const aiSessionSchema = z.object({
    id: z.string(),
    ...ownerShape,
    provider: aiProviderNameSchema,
    modelId: z.string(),
    title: z.string().nullable(),
    featureKey: z.string().nullable(),
    messageCount: countSchema,
    lastMessageAt: z.string().nullable(),
    createdAt: z.string(),
})

export type AiSession = z.infer<typeof aiSessionSchema>

/** A prompt without its text. */
export const aiPromptSchema = z.object({
    id: z.number(),
    ...ownerShape,
    name: z.string(),
    description: z.string().nullable(),
    stage: aiPromptStageSchema,
    featureKey: z.string().nullable(),
    sortOrder: z.number(),
    isActive: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
})

export type AiPrompt = z.infer<typeof aiPromptSchema>

export const aiConnectionListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    provider: createEnumParam(AI_PROVIDER_NAMES),
    status: createEnumParam(AI_CONNECTION_STATUSES),
    page: pageParam,
})

export const aiSessionListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    provider: createEnumParam(AI_PROVIDER_NAMES),
    featureKey: textParam,
    page: pageParam,
})

export const aiPromptListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    stage: createEnumParam(AI_PROMPT_STAGES),
    featureKey: textParam,
    isActive: booleanParam,
    page: pageParam,
})

type ListRequest<Query> = Partial<Query> & { limit?: number }

export type AiConnectionListQuery = ListRequest<z.infer<typeof aiConnectionListQuerySchema>>

export type AiSessionListQuery = ListRequest<z.infer<typeof aiSessionListQuerySchema>>

export type AiPromptListQuery = ListRequest<z.infer<typeof aiPromptListQuerySchema>>
