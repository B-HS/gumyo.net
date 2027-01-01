import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** What the app is made for. */
export const APP_PLATFORMS = ['ios', 'macos'] as const

export type AppPlatform = (typeof APP_PLATFORMS)[number]

/** The newest app of a platform. */
export const appBuildSchema = z.object({
    platform: z.enum(APP_PLATFORMS),
    version: z.string(),
    build: countSchema,
    size: countSchema,
    createdAt: isoDateStringSchema,
})

/** An address that installs the app. It works for an hour. */
export const appLinkSchema = z.object({ url: z.string(), expiresAt: isoDateStringSchema })

export type AppBuild = z.output<typeof appBuildSchema>
