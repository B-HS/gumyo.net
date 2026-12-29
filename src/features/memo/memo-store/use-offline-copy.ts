'use client'

import { useEffect } from 'react'
import { SERVICE_WORKER_PATH } from '@shared/memo/constants/offline'

/** Keeps the app on this device, so that it opens without a connection, and asks the browser not to clear what is stored. */
export const useOfflineCopy = () => {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return

        const keep = async () => {
            try {
                await navigator.serviceWorker.register(SERVICE_WORKER_PATH, { scope: '/' })
                await navigator.storage.persist()
            } catch (error) {
                console.warn('[memo] 화면을 기기에 두지 못했다', error)
            }
        }
        void keep()
    }, [])
}
