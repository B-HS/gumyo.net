import { z } from 'zod'
import { entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'
import { ownerShape } from '@shared/gumyo/lib/owner-shape'

const API_TOKEN_STATES = ['active', 'expired'] as const

export const apiTokenSchema = z.object({
    id: entityIdSchema,
    name: z.string().nullable(),
    /** End of the token, to tell it apart. Tokens from before 2026-12-28 have none. */
    last4: z.string().nullable(),
    /** Names such as `own:calendar:read`. */
    permissions: z.array(z.string()),
    expiresAt: isoDateStringSchema.nullable(),
    lastUsedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

/** `null` for a user without a limit. */
const perMinuteSchema = z.number().int().positive().nullable()

export const ownedApiTokenSchema = apiTokenSchema.extend({ ...ownerShape, perMinute: perMinuteSchema })

export const issuedApiTokenSchema = apiTokenSchema.omit({ lastUsedAt: true }).extend({ token: z.string().min(1) })

const apiEndpointSchema = z.object({ method: z.string(), path: z.string() })

const grantablePermissionSchema = z.object({
    name: z.string(),
    reach: z.enum(['own', 'all']),
    resource: z.string(),
    action: z.string(),
    endpoints: z.array(apiEndpointSchema),
})

/** What the visitor can give to a token at the moment. */
export const apiTokenChoicesSchema = z.object({ permissions: z.array(grantablePermissionSchema), perMinute: perMinuteSchema })

export const apiTokenListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    state: createEnumParam(API_TOKEN_STATES),
    page: pageParam,
})

export type ApiToken = z.infer<typeof apiTokenSchema>
export type GrantablePermission = z.infer<typeof grantablePermissionSchema>
export type ApiTokenIssueInput = { name?: string; expiresInDays: number; permissions: readonly string[] }
export type OwnedApiToken = z.infer<typeof ownedApiTokenSchema>
export type ApiTokenListQuery = z.infer<typeof apiTokenListQuerySchema>
