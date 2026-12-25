import { z } from 'zod'
import { createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** Every resume that a user can own. `resume` is 履歴書, `cv` is 職務経歴書 and `web` is the page of the resume site. */
export const RESUME_TYPES = ['resume', 'cv', 'web'] as const

export type ResumeType = (typeof RESUME_TYPES)[number]

export const resumeTypeSchema = z.enum(RESUME_TYPES)

export const OWN_RESUME_PATH = '/api/resume'

export const RESUME_ERROR_CODE = {
    NOT_FOUND: 'RESUME_NOT_FOUND',
    CONFLICT: 'RESUME_CONFLICT',
    SHOWN_ON_SITE: 'RESUME_SHOWN_ON_SITE',
} as const

export const RESUME_TITLE_MAX_LENGTH = 255

export const resumeTitleSchema = z.string().trim().min(1).max(RESUME_TITLE_MAX_LENGTH)

export const ownResumeSummarySchema = z.object({
    id: entityIdSchema,
    userId: z.string(),
    type: resumeTypeSchema,
    title: z.string(),
    isPublic: z.boolean(),
    isShownOnSite: z.boolean(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export const ownResumeSchema = ownResumeSummarySchema.extend({ data: z.unknown(), revision: z.string() })

export type OwnResumeSummary = z.infer<typeof ownResumeSummarySchema>
export type OwnResume = z.infer<typeof ownResumeSchema>

export const ownResumePageApiSchema = createApiPageSchema(ownResumeSummarySchema)

export const ownResumeApiSchema = createApiDataSchema(ownResumeSchema)

export const resumeCreateApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))

export const resumeUpdateApiSchema = createApiDataSchema(z.object({ success: z.literal(true), updatedAt: isoDateStringSchema, revision: z.string() }))

export const resumeDeleteApiSchema = createApiDataSchema(z.object({ success: z.literal(true) }))
