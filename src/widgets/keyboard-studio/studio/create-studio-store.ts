import { createStudioDocument, editKeys, type KeysEdit, type StudioDocument } from '@entities/keyboard-studio/kle/studio-document'
import { createListeners } from '@shared/lib/create-listeners'

/**
 * Holds the document outside React, so an event reads the latest keys and selection even before the screen is drawn again.
 * `editKeys` returns the reason when an edit is refused.
 */
export const createStudioStore = (initialJson: string) => {
    const { subscribe, notify } = createListeners()
    let document = createStudioDocument(initialJson)

    const commit = (next: StudioDocument) => {
        if (next === document) return
        document = next
        notify()
    }

    return {
        getDocument: () => document,
        subscribe,
        update: (change: (current: StudioDocument) => StudioDocument) => commit(change(document)),
        editKeys: (edit: KeysEdit) => {
            const result = editKeys(document, edit)
            commit(result.document)
            return result.error
        },
    }
}

export type StudioStore = ReturnType<typeof createStudioStore>
