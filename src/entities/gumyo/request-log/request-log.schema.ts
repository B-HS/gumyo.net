import { z } from 'zod'
import { countSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** `userEmail` and `userAgent` are `null` for those who may not see users. */
export const requestLogSchema = z.object({
    id: entityIdSchema,
    method: z.string(),
    path: z.string(),
    statusCode: z.number().int(),
    userId: z.string().nullable(),
    userEmail: z.string().nullable(),
    ip: z.string().nullable(),
    userAgent: z.string().nullable(),
    durationMs: countSchema.nullable(),
    errorCode: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

export type RequestLog = z.infer<typeof requestLogSchema>

export const requestLogPageApiSchema = createApiPageSchema(requestLogSchema)
