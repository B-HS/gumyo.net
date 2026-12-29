import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'

export const PUBLIC_THEMES = ['auto', 'light', 'dark'] as const

export type PublicTheme = (typeof PUBLIC_THEMES)[number]

/** How a memo is published. The hub takes all of it together. */
export const publicationSettingsSchema = z.object({
    slug: z.string(),
    audience: z.enum(['anyone', 'signed_in']).catch('signed_in'),
    /** From then on nobody finds it any more. */
    expiresAt: isoDateStringSchema.nullable(),
    includesChildren: z.boolean(),
    isIndexed: z.boolean(),
    allowsDuplicate: z.boolean(),
    showsPath: z.boolean(),
    theme: z.enum(PUBLIC_THEMES).catch('auto'),
    /** What an address shows in a message. Without them it is what the memo has itself. */
    title: z.string().nullable(),
    description: z.string().nullable(),
    imageFileId: z.string().nullable(),
})

export const publicationSchema = publicationSettingsSchema.extend({ pageId: z.string(), createdAt: isoDateStringSchema })

export type PublicationSettings = z.output<typeof publicationSettingsSchema>
export type Publication = z.output<typeof publicationSchema>
