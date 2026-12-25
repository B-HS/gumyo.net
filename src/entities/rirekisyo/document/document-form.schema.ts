import { z } from 'zod'
import {
    careerHistoryContentSchema,
    createEmptyCareerHistory,
    createEmptyJapaneseResume,
    japaneseResumeContentSchema,
} from '@entities/japanese-resume/japanese-resume-content.schema'
import { JAPANESE_RESUME_TYPES, type JapaneseResumeCreateInput, type JapaneseResumeDocument } from '@entities/japanese-resume/japanese-resume.schema'
import { toJapaneseEraDate } from '@shared/rirekisyo/lib/japanese-era'

/** Holds the contents of both types, so a new document keeps its input when the visitor looks at the other type. */
export const documentFormSchema = z.object({
    type: z.enum(JAPANESE_RESUME_TYPES),
    title: z.string().min(1),
    isPublic: z.boolean(),
    revision: z.string().optional(),
    resume: japaneseResumeContentSchema,
    cv: careerHistoryContentSchema,
})

export type DocumentFormValues = z.infer<typeof documentFormSchema>

/** @param today - becomes the date of creation of the new 履歴書 */
export const createNewDocumentValues = (today: Date): DocumentFormValues => {
    const { eraYear, month, day } = toJapaneseEraDate(today)

    return {
        type: 'resume',
        title: '',
        isPublic: false,
        resume: { ...createEmptyJapaneseResume(), creation_year: eraYear, creation_month: month, creation_day: day },
        cv: createEmptyCareerHistory(),
    }
}

export const toDocumentFormValues = (document: JapaneseResumeDocument): DocumentFormValues => ({
    type: document.type,
    title: document.title,
    isPublic: document.isPublic,
    revision: document.revision,
    resume: document.type === 'resume' ? document.data : createEmptyJapaneseResume(),
    cv: document.type === 'cv' ? document.data : createEmptyCareerHistory(),
})

export const toDocumentCreateInput = ({ type, title, isPublic, resume, cv }: DocumentFormValues): JapaneseResumeCreateInput =>
    type === 'resume' ? { type, title, isPublic, data: resume } : { type, title, isPublic, data: cv }
