import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const LOG_EVENT_STATES = ['resolved', 'unresolved'] as const

export const LOG_STATS_GROUPS = ['hour', 'service', 'errorCode'] as const

/** Levels of the hub, from the lowest to the highest. */
export const LOG_SEVERITY = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40, FATAL: 50 } as const

export type LogSeverityName = keyof typeof LOG_SEVERITY

const SEVERITY_NAMES = ['FATAL', 'ERROR', 'WARN', 'INFO', 'DEBUG'] as const satisfies readonly LogSeverityName[]

/** Names a severity. Devices may send any number, and one between two levels counts as the lower of them. */
export const getSeverityName = (severity: number): LogSeverityName => SEVERITY_NAMES.find((name) => severity >= LOG_SEVERITY[name]) ?? 'DEBUG'

export const logEventSchema = z.object({
    id: entityIdSchema,
    service: z.string(),
    errorCode: z.string(),
    errorDescription: z.string().nullable(),
    severity: z.number().int(),
    category: z.string().nullable(),
    deviceId: z.string().nullable(),
    firmwareVersion: z.string().nullable(),
    source: z.string().nullable(),
    correlationId: z.string().nullable(),
    sessionId: z.string().nullable(),
    retryCount: z.number().int().nullable(),
    occurredAt: isoDateStringSchema.nullable(),
    resolvedAt: isoDateStringSchema.nullable(),
    details: z.json(),
    ingestIp: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

export type LogEvent = z.infer<typeof logEventSchema>

const logStatSchema = z.object({
    key: z.string(),
    count: countSchema,
    errorCount: countSchema,
    firstAt: isoDateStringSchema,
    lastAt: isoDateStringSchema,
})

export type LogStat = z.infer<typeof logStatSchema>

export const logEventApiSchema = createApiDataSchema(logEventSchema)
export const logEventPageApiSchema = createApiPageSchema(logEventSchema)
export const logStatsApiSchema = createApiDataSchema(z.array(logStatSchema))
export const logResolutionApiSchema = createApiDataSchema(z.object({ resolved: z.boolean() }))
export const logResolutionCountApiSchema = createApiDataSchema(z.object({ resolved: countSchema }))
