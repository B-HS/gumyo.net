'use client'

import { type FC, useEffect } from 'react'

export const PwaRegistration: FC = () => {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) {
            return
        }

        const register = () => {
            void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined)
        }

        if (document.readyState === 'complete') {
            register()
            return
        }

        window.addEventListener('load', register)

        return () => window.removeEventListener('load', register)
    }, [])

    return null
}
