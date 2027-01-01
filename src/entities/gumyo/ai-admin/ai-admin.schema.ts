import { z } from 'zod'
import { AI_CONNECTION_STATUSES, AI_PROVIDER_NAMES, aiProviderSchema, aiSessionSchema } from '@entities/ai/ai.type'
import { countSchema } from '@shared/api/api-envelope'
import { createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'
import { ownerShape } from '@shared/gumyo/lib/owner-shape'

/** A connection of any user. The hub leaves its credentials out. */
export const aiConnectionSchema = aiProviderSchema.extend(ownerShape)

export type AiConnection = z.infer<typeof aiConnectionSchema>

/** A conversation of any user. */
export const adminAiSessionSchema = aiSessionSchema.extend({ ...ownerShape, messageCount: countSchema })

export type AdminAiSession = z.infer<typeof adminAiSessionSchema>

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

type ListRequest<Query> = Partial<Query> & { limit?: number }

export type AiConnectionListQuery = ListRequest<z.infer<typeof aiConnectionListQuerySchema>>

export type AiSessionListQuery = ListRequest<z.infer<typeof aiSessionListQuerySchema>>
