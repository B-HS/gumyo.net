'use client'

import { useEffect, useEffectEvent } from 'react'

type KeyboardShortcut = {
    key: string
    hasModifier?: boolean
    hasShift?: boolean
    /** On a Mac, Option writes another character, so the key is told by its place on the keyboard. */
    hasAlt?: boolean
    isRepeatable?: boolean
    isAllowedInEditable?: boolean
    isIgnoredInOverlay?: boolean
    onTrigger: () => void
}

const EDITABLE_SELECTOR = 'input, textarea, select, .cm-editor'
const OVERLAY_SELECTOR = '[role=dialog], [role=alertdialog], [role=menu]'

const HANGUL_JAMO = /^[ㄱ-ㅣ]$/
const LETTER_CODE = /^Key([A-Z])$/

/** Reads the Latin letter of the pressed key while a Hangul input source is on, when `event.key` is a jamo. */
const readKey = ({ key, code, altKey }: KeyboardEvent) => (((altKey || HANGUL_JAMO.test(key)) && LETTER_CODE.exec(code)?.[1]) || key).toLowerCase()

const isEditable = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || target.closest(EDITABLE_SELECTOR) !== null)

const isInOverlay = (target: EventTarget | null) => target instanceof Element && target.closest(OVERLAY_SELECTOR) !== null

export const useKeyboardShortcut = (shortcuts: readonly KeyboardShortcut[]) => {
    const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (!(event instanceof KeyboardEvent) || event.defaultPrevented) return

        const shortcut = shortcuts.find(
            ({ key, hasModifier = false, hasShift = false, hasAlt = false, isAllowedInEditable = false, isIgnoredInOverlay = false }) =>
                readKey(event) === key.toLowerCase() &&
                (event.ctrlKey || event.metaKey) === hasModifier &&
                event.shiftKey === hasShift &&
                event.altKey === hasAlt &&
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
