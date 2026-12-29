'use client'

import { useSyncExternalStore } from 'react'

const subscribe = (onStoreChange: () => void) => {
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', onStoreChange)
    viewport?.addEventListener('scroll', onStoreChange)
    return () => {
        viewport?.removeEventListener('resize', onStoreChange)
        viewport?.removeEventListener('scroll', onStoreChange)
    }
}

const readInset = () => {
    const viewport = window.visualViewport
    if (viewport?.scale !== 1) return 0
    return Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
}

/** The height in pixels that the keyboard of a phone covers. It is 0 while the page is zoomed in. */
export const useKeyboardInset = () => useSyncExternalStore(subscribe, readInset, () => 0)
