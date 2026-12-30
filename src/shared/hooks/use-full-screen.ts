'use client'

import { useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => {
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
}

const leaveFullScreen = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
}

/** Whether the page fills the screen. `canFill` is `false` where the browser does not allow it, as on an iPhone. */
export const useFullScreen = () => {
    const isFull = useSyncExternalStore(
        subscribe,
        () => Boolean(document.fullscreenElement),
        () => false,
    )
    const canFill = useSyncExternalStore(
        subscribe,
        () => Boolean(document.fullscreenEnabled),
        () => false,
    )

    const toggle = () => (isFull ? leaveFullScreen() : document.documentElement.requestFullscreen())

    return { isFull, canFill, toggle, leave: leaveFullScreen }
}
