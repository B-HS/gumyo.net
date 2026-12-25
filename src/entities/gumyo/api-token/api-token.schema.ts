import { z } from 'zod'
import { entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const API_TOKEN_STATES = ['active', 'expired'] as const

export const apiTokenSchema = z.object({
    id: entityIdSchema,
    name: z.string().nullable(),
    expiresAt: isoDateStringSchema.nullable(),
    lastUsedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const ownedApiTokenSchema = apiTokenSchema.extend({ userId: z.string(), userEmail: z.string() })

export const apiTokenListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    state: createEnumParam(API_TOKEN_STATES),
    page: pageParam,
})

export type ApiToken = z.infer<typeof apiTokenSchema>
export type OwnedApiToken = z.infer<typeof ownedApiTokenSchema>
export type ApiTokenListQuery = z.infer<typeof apiTokenListQuerySchema>
