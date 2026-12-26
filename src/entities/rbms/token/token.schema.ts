import { z } from 'zod'

export const apiTokenSchema = z.object({
    id: z.string(),
    label: z.string(),
    created_at: z.number().int(),
    last_used_at: z.number().int().nullable(),
})

/** The token itself is only shown once. */
export const issuedApiTokenSchema = z.object({ token: z.string(), created_at: z.number().int() })

export type ApiToken = z.infer<typeof apiTokenSchema>
export type IssuedApiToken = z.infer<typeof issuedApiTokenSchema>
