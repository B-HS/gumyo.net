'use client'

import { useEffect } from 'react'
import { LOGIN_PATH, SESSION_END_CHANNEL } from '@shared/mail/constants/site'

export const useSessionEndListener = () => {
    useEffect(() => {
        const channel = new BroadcastChannel(SESSION_END_CHANNEL)
        channel.onmessage = () => {
            if (window.location.pathname.endsWith(LOGIN_PATH)) return
            window.location.replace(`/${document.documentElement.lang}${LOGIN_PATH}`)
        }
        return () => channel.close()
    }, [])
}
