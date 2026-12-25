'use client'

import { useEffect, useEffectEvent } from 'react'

type KeyboardShortcut = {
    key: string
    hasModifier?: boolean
    hasShift?: boolean
    isRepeatable?: boolean
    isAllowedInEditable?: boolean
    isIgnoredInOverlay?: boolean
    onTrigger: () => void
}

const EDITABLE_SELECTOR = 'input, textarea, select, .cm-editor'
const OVERLAY_SELECTOR = '[role=dialog], [role=alertdialog], [role=menu]'

const isEditable = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || target.closest(EDITABLE_SELECTOR) !== null)

const isInOverlay = (target: EventTarget | null) => target instanceof Element && target.closest(OVERLAY_SELECTOR) !== null

export const useKeyboardShortcut = (shortcuts: readonly KeyboardShortcut[]) => {
    const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (!(event instanceof KeyboardEvent) || event.defaultPrevented || event.altKey) return

        const shortcut = shortcuts.find(
            ({ key, hasModifier = false, hasShift = false, isAllowedInEditable = false, isIgnoredInOverlay = false }) =>
                event.key.toLowerCase() === key.toLowerCase() &&
                (event.ctrlKey || event.metaKey) === hasModifier &&
                event.shiftKey === hasShift &&
                (isAllowedInEditable || !isEditable(event.target)) &&
                !(isIgnoredInOverlay && isInOverlay(event.target)),
        )
        if (shortcut === undefined) return

        event.preventDefault()
        if (!event.repeat || shortcut.isRepeatable) shortcut.onTrigger()
    })

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])
}
