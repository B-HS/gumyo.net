import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const hourlyRequestsSchema = z.object({ hour: isoDateStringSchema, count: countSchema, errorCount: countSchema })

export type HourlyRequests = z.infer<typeof hourlyRequestsSchema>

/** The hub leaves out everything that the viewer may not look at, so a missing part is not a zero. */
export const dashboardSchema = z.object({
    counts: z.object({
        users: countSchema.optional(),
        posts: countSchema.optional(),
        comments: countSchema.optional(),
        messages: countSchema.optional(),
        mailAccounts: countSchema.optional(),
        spotifyAccounts: countSchema.optional(),
        events: countSchema.optional(),
        resumes: countSchema.optional(),
        apiTokens: countSchema.optional(),
    }),
    todo: z.array(z.object({ kind: z.string(), count: countSchema })),
    sessions: z.object({ active: countSchema }).optional(),
    drive: z.object({ assets: countSchema, bytes: countSchema }).optional(),
    weather: z.object({ requests24h: countSchema, failed24h: countSchema }).optional(),
    logs: z.object({ events24h: countSchema, errors24h: countSchema, unresolved: countSchema }).optional(),
    requestsByHour: z.array(hourlyRequestsSchema).optional(),
})

export type Dashboard = z.infer<typeof dashboardSchema>
