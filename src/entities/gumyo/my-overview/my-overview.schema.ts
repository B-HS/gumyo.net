import { z } from 'zod'
import { countSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const serviceSchema = z.object({ isConfigured: z.boolean() })

export const myOverviewSchema = z.object({
    services: z.object({ ai: serviceSchema, spotify: serviceSchema, googleMail: serviceSchema }),
    ai: z.array(z.object({ id: entityIdSchema, provider: z.string(), status: z.string(), statusDetail: z.string().nullable() })),
    mail: z.array(
        z.object({
            id: entityIdSchema,
            email: z.string(),
            isActive: z.boolean(),
            lastSyncAt: isoDateStringSchema.nullable(),
            lastSyncStatus: z.string().nullable(),
        }),
    ),
    drive: z.object({ used: countSchema, total: countSchema }),
    counts: z.object({
        apiTokens: countSchema,
        weatherKeys: countSchema,
        spotifyKeys: countSchema,
        widgetTokens: countSchema,
        spotifyAccounts: countSchema,
        events: countSchema,
        calendarGroups: countSchema,
        folders: countSchema,
        assets: countSchema,
        resumes: countSchema,
    }),
    expiring: z.array(
        z.object({
            kind: z.enum(['apiToken', 'weatherKey', 'spotifyKey']),
            id: entityIdSchema,
            name: z.string().nullable(),
            expiresAt: isoDateStringSchema,
        }),
    ),
})

export type MyOverview = z.infer<typeof myOverviewSchema>
