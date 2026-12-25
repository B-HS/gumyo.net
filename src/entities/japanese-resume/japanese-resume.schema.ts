import { z } from 'zod'
import {
    type CareerHistoryContent,
    type JapaneseResumeContent,
    storedCareerHistorySchema,
    storedJapaneseResumeSchema,
} from '@entities/japanese-resume/japanese-resume-content.schema'
import { type OwnResumeSummary, ownResumeSchema, resumeTypeSchema } from '@entities/japanese-resume/own-resume.schema'
import { createApiDataSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'

export const JAPANESE_RESUME_TYPES = ['resume', 'cv'] as const

export type JapaneseResumeType = (typeof JAPANESE_RESUME_TYPES)[number]

export type JapaneseResumeSummary = OwnResumeSummary & { type: JapaneseResumeType }

const documentSchema = z.discriminatedUnion('type', [
    ownResumeSchema.extend({ type: z.literal('resume'), data: storedJapaneseResumeSchema }),
    ownResumeSchema.extend({ type: z.literal('cv'), data: storedCareerHistorySchema }),
    ownResumeSchema.extend({ type: z.literal('web') }),
])

/** A stored document with its content. Check `type` to narrow `data`. */
export type JapaneseResumeDocument = Exclude<z.infer<typeof documentSchema>, { type: 'web' }>

const contentItemSchema = z.object({ id: entityIdSchema, type: resumeTypeSchema, title: z.string(), data: z.record(z.string(), z.unknown()) })

/** A document as it is stored, for reading only. */
export type JapaneseResumeContentItem = z.infer<typeof contentItemSchema> & { type: JapaneseResumeType }

export const japaneseResumeApiSchema = createApiDataSchema(documentSchema)

export const japaneseResumeContentPageApiSchema = createApiPageSchema(contentItemSchema)

type ContentInput = { type: 'resume'; data: JapaneseResumeContent } | { type: 'cv'; data: CareerHistoryContent }

export type JapaneseResumeCreateInput = ContentInput & { title: string; isPublic: boolean }

/** `revision` is the one that the edited content came with. The hub refuses the change when the content was saved elsewhere since then. */
export type JapaneseResumeUpdateInput = { title?: string; isPublic?: boolean; data?: ContentInput['data']; revision?: string }

export const isJapaneseResumeType = (type: string): type is JapaneseResumeType => JAPANESE_RESUME_TYPES.some((name) => name === type)
