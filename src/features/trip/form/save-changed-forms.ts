export type SaveResult = 'saved' | 'invalid' | 'failed' | 'conflict'

export type RegisteredForm = {
    id: string
    label: string
    isDirty: boolean
    isInvalid: boolean
    isBlocked: boolean
    /** Compares the current values with the saved ones, without waiting for a render. */
    getIsDirty: () => boolean
    submit: () => Promise<SaveResult>
    reset: () => void
}

export type SaveFailure = Pick<RegisteredForm, 'id' | 'label'> & { result: Exclude<SaveResult, 'saved'> }

/**
 * Saves the forms with changes one after another, in the given order. A form that fails does not stop the next one.
 * @returns the forms that were not saved
 */
export const saveChangedForms = async (forms: readonly RegisteredForm[]) => {
    const failures: SaveFailure[] = []

    for (const { id, label, getIsDirty, submit } of forms) {
        if (!getIsDirty()) continue

        const result = await submit()
        if (result !== 'saved') failures.push({ id, label, result })
    }

    return failures
}
