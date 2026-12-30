import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'

type SaveShortcutOptions = {
    /** Pass `false` for a form that itself may be inside a dialog. */
    isIgnoredInOverlay?: boolean
}

const SAVE_KEY = 's'
const CONFIRM_DIALOG_SELECTOR = '[role=alertdialog]'

/** Saves with Ctrl/Cmd+S, also from inside an input, but never while a question waits for an answer. */
export const useSaveShortcut = (onSave: () => void, { isIgnoredInOverlay = true }: SaveShortcutOptions = {}) =>
    useKeyboardShortcut([
        {
            key: SAVE_KEY,
            hasModifier: true,
            isAllowedInEditable: true,
            isIgnoredInOverlay,
            onTrigger: () => {
                if (document.querySelector(CONFIRM_DIALOG_SELECTOR) === null) onSave()
            },
        },
    ])
