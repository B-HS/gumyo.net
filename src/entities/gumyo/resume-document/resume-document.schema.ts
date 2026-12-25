import { z } from 'zod'
import { RESUME_CONTENT_SCHEMA } from '@entities/gumyo/resume-document/resume-content.schema'
import {
    type OwnResume,
    ownResumeApiSchema,
    ownResumePageApiSchema,
    type OwnResumeSummary,
    ownResumeSummarySchema,
    resumeTitleSchema,
    type ResumeType,
} from '@entities/japanese-resume/own-resume.schema'
import { createApiDataSchema, createApiPageSchema, entityIdSchema, type Paginated } from '@shared/api/api-envelope'

export type ResumeScope = 'own' | 'all'

export type OwnResumeListQuery = { q?: string; type?: ResumeType; page: number; limit?: number }
export type AnyResumeListQuery = OwnResumeListQuery & { isPublic?: boolean; userId?: string }

const anyResumeSummarySchema = ownResumeSummarySchema.extend({ userEmail: z.string() })

const anyResumeSchema = anyResumeSummarySchema.extend({ data: z.unknown() })

export type AnyResumeSummary = z.infer<typeof anyResumeSummarySchema>
export type OwnResume = z.infer<typeof ownResumeSchema>
type AnyResume = z.infer<typeof anyResumeSchema>

export type ResumePageByScope = { own: Paginated<OwnResumeSummary>; all: Paginated<AnyResumeSummary> }
export type ResumeByScope = { own: OwnResume; all: AnyResume }

export const resumeListApiSchema: { [Scope in ResumeScope]: z.ZodType<ResumePageByScope[Scope]> } = {
    own: ownResumePageApiSchema,
    all: createApiPageSchema(anyResumeSummarySchema),
}

export const resumeApiSchema: { [Scope in ResumeScope]: z.ZodType<ResumeByScope[Scope]> } = {
    own: ownResumeApiSchema,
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

export const resumeVisibilityApiSchema = createApiDataSchema(anyResumeSummarySchema)

export const anyResumeDeleteApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))
