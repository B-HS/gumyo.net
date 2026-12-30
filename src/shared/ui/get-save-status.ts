import type { SaveStatus } from '@shared/ui/save-bar'

type SaveState = {
    isSaving: boolean
    isDirty: boolean
    isInvalid: boolean
    /** What stopped the last save, or `null`. A conflict is told before an invalid field. */
    problem: 'failed' | 'conflict' | null
    /** Whether an unchanged form says that it is saved. */
    hasSaved: boolean
}

/** Works out what a `SaveBar` says about a form. */
export const getSaveStatus = ({ isSaving, isDirty, isInvalid, problem, hasSaved }: SaveState): SaveStatus => {
    if (isSaving) return 'saving'
    if (!isDirty) return hasSaved ? 'saved' : 'clean'
    if (problem === 'conflict') return 'conflict'
    if (isInvalid) return 'invalid'
    return problem ?? 'dirty'
}
