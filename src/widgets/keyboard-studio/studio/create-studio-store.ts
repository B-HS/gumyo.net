import { createStudioDocument, editKeys, type KeysEdit, type StudioDocument } from '@entities/keyboard-studio/kle/studio-document'

/**
 * Holds the document outside React, so an event reads the latest keys and selection even before the screen is drawn again.
 * `editKeys` returns the reason when an edit is refused.
 */
export const createStudioStore = (initialJson: string) => {
    const listeners = new Set<() => void>()
    let document = createStudioDocument(initialJson)

    const commit = (next: StudioDocument) => {
        if (next === document) return
        document = next
        listeners.forEach((listener) => listener())
    }

    return {
        getDocument: () => document,
        subscribe: (listener: () => void) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        update: (change: (current: StudioDocument) => StudioDocument) => commit(change(document)),
        editKeys: (edit: KeysEdit) => {
            const result = editKeys(document, edit)
            commit(result.document)
            return result.error
        },
    }
}

export type StudioStore = ReturnType<typeof createStudioStore>
