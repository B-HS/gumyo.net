'use client'

import { useEffect } from 'react'

const SERVICE_WORKER_PATH = '/sw.js'
const SERVICE_WORKER_SCOPE = '/'

/** Registers the service worker of the site once everything on the page has loaded. It does nothing while developing. */
export const useServiceWorker = () => {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return

        const register = () =>
            void navigator.serviceWorker.register(SERVICE_WORKER_PATH, { scope: SERVICE_WORKER_SCOPE }).catch((error: unknown) => {
                console.warn('서비스 워커를 등록하지 못했다', error)
            })

        if (document.readyState === 'complete') {
            register()
            return
        }

        window.addEventListener('load', register)
        return () => window.removeEventListener('load', register)
    }, [])
}
