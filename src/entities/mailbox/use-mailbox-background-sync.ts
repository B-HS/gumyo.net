'use client'

import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react'
import {
    getAutosyncIntervalMs,
    getAutosyncOption,
    getAutosyncServerOption,
    subscribeAutosyncOption,
} from '@entities/mailbox/mailbox-autosync-setting'

const VISIBILITY_THRESHOLD_MS = 60_000

/**
 * Calls `syncAll` at the interval that the visitor chose, and on return to a tab that has not synced for a minute. Hidden tabs do not sync.
 * The timer runs in a worker because browsers slow down the timers of a page in the background.
 */
export const useMailboxBackgroundSync = (syncAll: () => Promise<void>) => {
    const lastSyncAtRef = useRef(0)
    const option = useSyncExternalStore(subscribeAutosyncOption, getAutosyncOption, getAutosyncServerOption)
    const intervalMs = getAutosyncIntervalMs(option)

    const syncNow = useEffectEvent(() => {
        lastSyncAtRef.current = Date.now()
        void syncAll()
    })

    useEffect(() => {
        if (intervalMs <= 0) return

        lastSyncAtRef.current = Date.now()
        const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage('tick'), ${intervalMs})`], { type: 'application/javascript' }))
        const worker = new Worker(url)

        worker.onmessage = () => {
            if (document.visibilityState === 'visible') syncNow()
        }

        const handleVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return
            if (Date.now() - lastSyncAtRef.current >= VISIBILITY_THRESHOLD_MS) syncNow()
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)

        return () => {
            worker.terminate()
            URL.revokeObjectURL(url)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }, [intervalMs])
}
