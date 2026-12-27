import { z } from 'zod'
import { createApiDataSchema, createApiPageSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const metricsLogSchema = z.object({
    deviceId: z.string(),
    tokenAlias: z.string(),
    hostname: z.string().nullable(),
    agentVersion: z.string().nullable(),
    payload: z.record(z.string(), z.unknown()),
    receivedAt: isoDateStringSchema,
})

const metricsPointSchema = z.object({ t: isoDateStringSchema, v: z.number() }).transform(({ t, v }) => ({ measuredAt: t, value: v }))

export const metricsLogPageApiSchema = createApiPageSchema(metricsLogSchema)
export const metricsSeriesApiSchema = createApiDataSchema(z.object({ points: z.array(metricsPointSchema) })).transform(({ points }) => points)

export type MetricsLog = z.infer<typeof metricsLogSchema> & { position: number }
export type MetricsPoint = z.infer<typeof metricsPointSchema>
