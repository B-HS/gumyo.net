'use client'

import { useEffect } from 'react'

const SERVICE_WORKER_PATH = '/sw.js'

export const useServiceWorker = () => {
    useEffect(() => {
        if (!('serviceWorker' in navigator)) return
        navigator.serviceWorker.register(SERVICE_WORKER_PATH).catch((error: unknown) => {
            console.warn('[mail] 서비스 워커를 등록하지 못했다', error)
        })
    }, [])
}
