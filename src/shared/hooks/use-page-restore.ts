'use client'

import { useEffect, useEffectEvent } from 'react'

/** Calls `onRestore` when the visitor comes back with the back button to a page that the browser kept as it was, with every pending state still set. */
export const usePageRestore = (onRestore: () => void) => {
    const handlePageShow = useEffectEvent(({ persisted }: PageTransitionEvent) => {
        if (persisted) onRestore()
    })

    useEffect(() => {
        const listener = (event: PageTransitionEvent) => handlePageShow(event)

        window.addEventListener('pageshow', listener)
        return () => window.removeEventListener('pageshow', listener)
    }, [])
}
