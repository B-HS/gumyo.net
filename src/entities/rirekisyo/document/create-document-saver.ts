import { knownCareerHistorySchema, knownJapaneseResumeSchema } from '@entities/japanese-resume/japanese-resume-content.schema'
import { getJapaneseResume, updateJapaneseResume } from '@entities/japanese-resume/japanese-resume.api'
import type { JapaneseResumeCreateInput, JapaneseResumeDocument } from '@entities/japanese-resume/japanese-resume.schema'
import { RESUME_ERROR_CODE } from '@entities/japanese-resume/own-resume.schema'
import { DocumentConflictError } from '@entities/rirekisyo/document/document-conflict-error'
import { isApiError, isUnconfirmedStatus } from '@shared/api/api-error'

/** Fields that can change without a new `revision`, so they are sent only when the visitor changed them. */
export const DOCUMENT_SETTING_FIELDS = ['title', 'isPublic'] as const

export type DocumentSaveInput = {
    document: JapaneseResumeCreateInput
    changedSettings: readonly (typeof DOCUMENT_SETTING_FIELDS)[number][]
    revision?: string
}

const toComparableContent = ({ type, data }: Pick<JapaneseResumeCreateInput, 'type' | 'data'>) =>
    JSON.stringify((type === 'resume' ? knownJapaneseResumeSchema : knownCareerHistorySchema).parse(data))

const isStored = (stored: JapaneseResumeDocument, { document, changedSettings }: DocumentSaveInput) =>
    changedSettings.every((name) => stored[name] === document[name]) && toComparableContent(stored) === toComparableContent(document)

/**
 * Creates the function that saves one document and returns its new `revision`.
 * It remembers the saves whose answer was lost. When the stored document turns out to be one of them, it goes on from there instead of reporting a conflict.
 * A document that was really changed elsewhere throws `DocumentConflictError`.
 */
export const createDocumentSaver = (id: number) => {
    let unconfirmedInputs: DocumentSaveInput[] = []

    const save = async (input: DocumentSaveInput): Promise<{ revision: string }> => {
        const { document, revision } = input
        const changedSettings = DOCUMENT_SETTING_FIELDS.filter((name) =>
            [...unconfirmedInputs, input].some((sent) => sent.changedSettings.includes(name)),
        )
        const sentInput = { document, revision, changedSettings }

        try {
            const saved = await updateJapaneseResume(id, {
                ...Object.fromEntries(changedSettings.map((name) => [name, document[name]])),
                data: document.data,
                revision,
            })
            unconfirmedInputs = []
            return saved
        } catch (error) {
            const isUnconfirmed = isApiError(error) && isUnconfirmedStatus(error.status)
            const isConflict = isApiError(error) && error.code === RESUME_ERROR_CODE.CONFLICT
            if (!isUnconfirmed && !isConflict) throw error
            if (isUnconfirmed) unconfirmedInputs = [...unconfirmedInputs, sentInput]

            const stored = await getJapaneseResume(id).catch(() => null)
            if (stored === null) throw error
            if (isStored(stored, sentInput)) {
                unconfirmedInputs = []
                return { revision: stored.revision }
            }
            if (isUnconfirmed) throw error
            if (!unconfirmedInputs.some((sent) => isStored(stored, sent))) throw new DocumentConflictError(stored)

            unconfirmedInputs = []
            return save({ ...sentInput, revision: stored.revision })
        }
    }

    return save
}
