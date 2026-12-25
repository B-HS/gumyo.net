import { z } from 'zod'
import { RESUME_CONTENT_SCHEMA, RESUME_TYPES, type ResumeType } from '@entities/gumyo/resume-document/resume-content.schema'
import { createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema, type Paginated } from '@shared/api/api-envelope'

export const RESUME_ERROR_CODE = {
    NOT_FOUND: 'RESUME_NOT_FOUND',
    CONFLICT: 'RESUME_CONFLICT',
    SHOWN_ON_SITE: 'RESUME_SHOWN_ON_SITE',
} as const

export const RESUME_TITLE_MAX_LENGTH = 255

export type ResumeScope = 'own' | 'all'

export type OwnResumeListQuery = { q?: string; type?: ResumeType; page: number; limit?: number }
export type AnyResumeListQuery = OwnResumeListQuery & { isPublic?: boolean; userId?: string }

export const resumeTypeSchema = z.enum(RESUME_TYPES)

export const resumeTitleSchema = z.string().trim().min(1).max(RESUME_TITLE_MAX_LENGTH)

const resumeSummarySchema = z.object({
    id: entityIdSchema,
    userId: z.string(),
    type: resumeTypeSchema,
    title: z.string(),
    isPublic: z.boolean(),
    isShownOnSite: z.boolean(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

const anyResumeSummarySchema = resumeSummarySchema.extend({ userEmail: z.string() })

const ownResumeSchema = resumeSummarySchema.extend({ data: z.unknown(), revision: z.string() })

const anyResumeSchema = anyResumeSummarySchema.extend({ data: z.unknown() })

export type OwnResumeSummary = z.infer<typeof resumeSummarySchema>
export type AnyResumeSummary = z.infer<typeof anyResumeSummarySchema>
export type OwnResume = z.infer<typeof ownResumeSchema>
export type AnyResume = z.infer<typeof anyResumeSchema>

export type ResumePageByScope = { own: Paginated<OwnResumeSummary>; all: Paginated<AnyResumeSummary> }
export type ResumeByScope = { own: OwnResume; all: AnyResume }

export const resumeListApiSchema: { [Scope in ResumeScope]: z.ZodType<ResumePageByScope[Scope]> } = {
    own: createApiPageSchema(resumeSummarySchema),
    all: createApiPageSchema(anyResumeSummarySchema),
}

export const resumeApiSchema: { [Scope in ResumeScope]: z.ZodType<ResumeByScope[Scope]> } = {
    own: createApiDataSchema(ownResumeSchema),
    all: createApiDataSchema(anyResumeSchema),
}

const resumeCreateBaseSchema = z.object({ title: resumeTitleSchema, isPublic: z.boolean() })

export const resumeCreateRequestSchema = z.discriminatedUnion('type', [
    resumeCreateBaseSchema.extend({ type: z.literal('resume'), data: RESUME_CONTENT_SCHEMA.resume }),
    resumeCreateBaseSchema.extend({ type: z.literal('cv'), data: RESUME_CONTENT_SCHEMA.cv }),
    resumeCreateBaseSchema.extend({ type: z.literal('web'), data: RESUME_CONTENT_SCHEMA.web }),
])

const resumeUpdateBaseSchema = z.object({
    title: resumeTitleSchema.optional(),
    isPublic: z.boolean().optional(),
    revision: z.string().optional(),
    force: z.boolean().optional(),
})

export const resumeUpdateRequestSchema = z.discriminatedUnion('type', [
    resumeUpdateBaseSchema.extend({ type: z.literal('resume'), data: RESUME_CONTENT_SCHEMA.resume.optional() }),
    resumeUpdateBaseSchema.extend({ type: z.literal('cv'), data: RESUME_CONTENT_SCHEMA.cv.optional() }),
    resumeUpdateBaseSchema.extend({ type: z.literal('web'), data: RESUME_CONTENT_SCHEMA.web.optional() }),
])

/** What an update may carry. `data` is checked against the content of `type`, which is the type of the stored resume. */
export type ResumeUpdateInput = z.input<typeof resumeUpdateBaseSchema> & { type: ResumeType; data?: unknown }

export type ResumeCreateInput = z.input<typeof resumeCreateBaseSchema> & { type: ResumeType; data: unknown }

export const resumeCreateApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))

export const resumeUpdateApiSchema = createApiDataSchema(z.object({ success: z.literal(true), updatedAt: isoDateStringSchema, revision: z.string() }))

export const resumeDeleteApiSchema = createApiDataSchema(z.object({ success: z.literal(true) }))

export const resumeVisibilityApiSchema = createApiDataSchema(anyResumeSummarySchema)

export const anyResumeDeleteApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))
