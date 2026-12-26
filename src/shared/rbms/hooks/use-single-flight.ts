'use client'

import { useRef } from 'react'

/**
 * Returns a function that starts a request unless the one it started before is still running.
 * `isPending` only blocks from the next render on, so the second press of a quick double press gets past it.
 */
export const useSingleFlight = () => {
    const isRunningRef = useRef(false)

    const release = () => {
        isRunningRef.current = false
    }

    return (start: () => Promise<unknown>) => {
        if (isRunningRef.current) return

        isRunningRef.current = true
        void start().then(release, release)
    }
}
