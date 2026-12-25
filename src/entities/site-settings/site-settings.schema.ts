import { z } from 'zod'
import {
    adminSiteLinkSchema,
    invalidSiteLinkSchema,
    SITE_LINK_INPUT_SCHEMA,
    SITE_LINK_LIMIT,
    siteLinkSchema,
} from '@entities/site-settings/site-link.schema'
import { createApiDataSchema, entityIdSchema } from '@shared/api/api-envelope'
import { isDateOnly } from '@shared/lib/date-only'

export const SITE_SETTINGS_ERROR_CODE = { CONFLICT: 'BLOG_SITE_LINK_CONFLICT' } as const

export const SITE_PROFILE_LIMIT = {
    NAME_MAX: 100,
    HANDLE_MAX: 50,
    ROLE_LABEL_MAX: 100,
    TAGLINE_MAX: 200,
    LOG_BIO_MAX: 200,
    LOCATION_MAX: 100,
} as const

const CONTROL_CHARACTER_PATTERN = /[\p{Cc}\p{Zl}\p{Zp}]/u

/** Whether the text has a line break or another control character, which the hub refuses in every profile field. */
export const hasControlCharacter = (value: string) => CONTROL_CHARACTER_PATTERN.test(value)

const createProfileTextSchema = (min: number, max: number) =>
    z
        .string()
        .trim()
        .min(min)
        .max(max)
        .refine((value) => !hasControlCharacter(value))

const startedOnSchema = z.string().refine(isDateOnly).nullable()

const siteProfileSchema = z.object({
    name: z.string(),
    handle: z.string(),
    roleLabel: z.string(),
    tagline: z.string(),
    logBio: z.string(),
    startedOn: startedOnSchema,
    location: z.string(),
})

export type SiteProfile = z.infer<typeof siteProfileSchema>

const siteProfileInputSchema = z.object({
    name: createProfileTextSchema(1, SITE_PROFILE_LIMIT.NAME_MAX),
    handle: createProfileTextSchema(1, SITE_PROFILE_LIMIT.HANDLE_MAX),
    roleLabel: createProfileTextSchema(1, SITE_PROFILE_LIMIT.ROLE_LABEL_MAX),
    tagline: createProfileTextSchema(1, SITE_PROFILE_LIMIT.TAGLINE_MAX),
    logBio: createProfileTextSchema(0, SITE_PROFILE_LIMIT.LOG_BIO_MAX),
    startedOn: startedOnSchema,
    location: createProfileTextSchema(0, SITE_PROFILE_LIMIT.LOCATION_MAX),
})

export const siteSettingsApiSchema = createApiDataSchema(
    z.object({ profile: siteProfileSchema.nullable(), about: z.array(siteLinkSchema), tools: z.array(siteLinkSchema) }),
)

const adminSiteSettingsSchema = z.object({
    version: z.string(),
    profile: siteProfileSchema.nullable(),
    about: z.array(adminSiteLinkSchema),
    tools: z.array(adminSiteLinkSchema),
    invalid: z.array(invalidSiteLinkSchema).optional(),
})

export type AdminSiteSettings = z.infer<typeof adminSiteSettingsSchema>

export const adminSiteSettingsApiSchema = createApiDataSchema(adminSiteSettingsSchema)

export const siteSettingsSaveRequestSchema = z.object({
    version: z.string(),
    force: z.boolean().optional(),
    removeInvalidIds: z.array(entityIdSchema).optional(),
    profile: siteProfileInputSchema,
    about: z.array(SITE_LINK_INPUT_SCHEMA.about).max(SITE_LINK_LIMIT.PER_SECTION),
    tools: z.array(SITE_LINK_INPUT_SCHEMA.tools).max(SITE_LINK_LIMIT.PER_SECTION),
})

export type SiteSettingsSaveRequest = z.infer<typeof siteSettingsSaveRequestSchema>
