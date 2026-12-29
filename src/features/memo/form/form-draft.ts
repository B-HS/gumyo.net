import { z } from 'zod'
import { type FormAnswers, NO_ANSWERS } from '@entities/memo/form/form'
import { memoValuesSchema } from '@entities/memo/database/value.schema'

/** The hub makes only one row for each `id`, however often the answers arrive. */
export type FormDraft = FormAnswers & { id: string }

const draftSchema = z.object({ id: z.string(), title: z.string(), values: memoValuesSchema })

export const createDraftKey = (viewId: string) => `memo-form:${viewId}`

/** Reads what the device has kept, or `null` when that is nothing that makes sense. */
export const readDraft = (stored: string | null): FormDraft | null => {
    if (stored === null) return null
    try {
        return draftSchema.nullable().catch(null).parse(JSON.parse(stored))
    } catch {
        return null
    }
}

export const createDraft = (answers: FormAnswers = NO_ANSWERS): FormDraft => ({ id: crypto.randomUUID(), ...answers })
