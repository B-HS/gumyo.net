'use client'

import { useEffect } from 'react'

/**
 * Asks before the tab is closed or reloaded while `isEnabled` is true. Navigation inside the app is not blocked.
 */
export const useUnsavedChangesWarning = (isEnabled: boolean) => {
    useEffect(() => {
        if (!isEnabled) return

        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault()
            event.returnValue = ''
        }

        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
    }, [isEnabled])
}
