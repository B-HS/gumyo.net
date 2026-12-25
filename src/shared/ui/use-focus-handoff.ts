'use client'

type FindNextFocus = (leaving: HTMLElement) => () => HTMLElement | null | undefined

/**
 * Ref for an element that can leave the document while the keyboard focus is on or inside it. The focus moves on instead of being lost.
 * `findNextFocus` runs while the element is still in place, and the function it returns runs once the screen has changed.
 * Focus from a pointer does not move, so that the page does not jump and no on-screen keyboard opens.
 */
export const useFocusHandoff = (findNextFocus: FindNextFocus) => (element: HTMLElement | null) => {
    if (!element) return

    return () => {
        const focused = document.activeElement
        if (!element.contains(focused) || !focused?.matches(':focus-visible')) return

        const getNextFocus = findNextFocus(element)
        queueMicrotask(() => {
            if (!element.isConnected) getNextFocus()?.focus()
        })
    }
}
