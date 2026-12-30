import { z } from 'zod'
import { createApiDataSchema, createApiPageSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { createEnumParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'
import { ownerShape } from '@shared/gumyo/lib/owner-shape'

const USER_SESSION_STATES = ['active', 'expired', 'all'] as const

const USER_SESSION_SORTS = ['createdAt', 'updatedAt', 'expiresAt'] as const

/** Without `state` the hub answers only the sessions that still work. */
export const userSessionListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    state: createEnumParam(USER_SESSION_STATES),
    sort: createEnumParam(USER_SESSION_SORTS),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

export type UserSessionListQuery = Partial<z.infer<typeof userSessionListQuerySchema>> & { limit?: number }

const userSessionSchema = z.object({
    id: z.string(),
    ...ownerShape,
    ipAddress: z.string().nullable(),
    userAgent: z.string().nullable(),
    impersonatedBy: z.string().nullable(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
    expiresAt: isoDateStringSchema,
    isCurrent: z.boolean(),
})

export type UserSession = z.infer<typeof userSessionSchema>

export const userSessionListApiSchema = createApiPageSchema(userSessionSchema)
export const endedSessionApiSchema = createApiDataSchema(z.object({ id: z.string(), userId: z.string() }))
