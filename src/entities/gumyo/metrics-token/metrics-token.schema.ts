import { z } from 'zod'
import { entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const METRICS_TOKEN_SCOPES = ['client', 'admin'] as const
export const METRICS_TOKEN_STATES = ['active', 'expired', 'revoked'] as const
export const METRICS_TOKEN_DEFAULT_DAILY_LIMIT = 20_000
export const METRICS_TOKEN_MAX_DAILY_LIMIT = 1_000_000
export const METRICS_TOKEN_MAX_ALIAS_LENGTH = 100

export const metricsTokenSchema = z.object({
    id: entityIdSchema,
    alias: z.string(),
    scope: z.enum(METRICS_TOKEN_SCOPES),
    dailyLimit: z.number().int(),
    expiresAt: isoDateStringSchema.nullable(),
    lastUsedAt: isoDateStringSchema.nullable(),
    revokedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const issuedMetricsTokenSchema = z.object({ id: entityIdSchema, token: z.string().min(1) })

/** What the hub knows of a device from its last report. `isOnline` is false once it has missed several of them. */
export const metricsDeviceSchema = z
    .object({
        deviceId: z.string(),
        tokenId: z.number().int(),
        tokenAlias: z.string(),
        hostname: z.string().nullable(),
        os: z.string().nullable(),
        arch: z.string().nullable(),
        agentVersion: z.string().nullable(),
        firstSeenAt: isoDateStringSchema,
        lastSeenAt: isoDateStringSchema,
        online: z.boolean(),
    })
    .transform(({ online, ...device }) => ({ ...device, isOnline: online }))

export type MetricsDevice = z.infer<typeof metricsDeviceSchema>
export type MetricsToken = z.infer<typeof metricsTokenSchema>
export type MetricsTokenScope = MetricsToken['scope']
export type MetricsTokenState = (typeof METRICS_TOKEN_STATES)[number]
export type MetricsTokenInput = { alias: string; scope: MetricsTokenScope; expiresInDays?: number; dailyLimit?: number }

/**
 * State of a token at `now`. A revoked token stays revoked after its end date.
 * @param now - milliseconds, such as `dataUpdatedAt` of the query
 */
export const getMetricsTokenState = ({ revokedAt, expiresAt }: Pick<MetricsToken, 'revokedAt' | 'expiresAt'>, now: number): MetricsTokenState => {
    if (revokedAt !== null) return 'revoked'
    return expiresAt !== null && Date.parse(expiresAt) < now ? 'expired' : 'active'
}
