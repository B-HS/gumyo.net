'use client'

import { toast } from 'sonner'
import { deleteSelection, parseFragmentKeys, pasteKeys } from '@entities/keyboard-studio/kle/edit'
import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { createDefaultMetadata } from '@entities/keyboard-studio/kle/key'
import { serializeKle } from '@entities/keyboard-studio/kle/serialize'
import { type KeysEdit, parseText } from '@entities/keyboard-studio/kle/studio-document'
import { copyText } from '@shared/lib/copy-text'
import { getKeyUnit } from '@shared/keyboard-studio/lib/get-key-unit'
import type { StudioStore } from '@widgets/keyboard-studio/studio/create-studio-store'

const CLIPBOARD_ERROR = 'Clipboard is unavailable'

const readClipboard = async () => {
    try {
        return await navigator.clipboard.readText()
    } catch {
        return null
    }
}

/** Cutting removes the copied keys only after the copy worked, and not when the layout changed in the meantime. */
export const useKeyClipboard = (store: StudioStore, onEditKeys: (edit: KeysEdit) => void) => {
    const copySelection = async () => {
        store.update(parseText)
        const { keyboard, selectedIndices } = store.getDocument()
        if (!keyboard || selectedIndices.length === 0) return false

        const keys = selectedIndices.map((index) => keyboard.keys[index])
        return copyText(formatKleJson(serializeKle({ meta: createDefaultMetadata(), keys })), {
            success: `Copied ${keys.length} ${getKeyUnit(keys.length)}`,
            error: CLIPBOARD_ERROR,
        })
    }

    const cutSelection = async () => {
        store.update(parseText)
        const { rawJson, selectedIndices } = store.getDocument()
        const isCopied = await copySelection()
        if (!isCopied || store.getDocument().rawJson !== rawJson) return
        onEditKeys((keys) => deleteSelection(keys, selectedIndices))
    }

    const paste = async () => {
        const text = await readClipboard()
        if (text === null) {
            toast.error(CLIPBOARD_ERROR)
            return
        }

        const fragment = parseFragmentKeys(text)
        if (!fragment.ok) {
            toast.error(fragment.error)
            return
        }
        onEditKeys(pasteKeys(fragment.keys))
    }

    return { copySelection, cutSelection, paste }
}
