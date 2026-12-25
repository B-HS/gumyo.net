'use client'

import { useEffect, useState } from 'react'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { LOGIN_PATH } from '@shared/mail/constants/site'
import { clearSessionData } from '@shared/mail/lib/clear-session-data'

export const useLoginSessionCleanup = () => {
    const pathname = useSitePathname()
    const [entryPathname] = useState(pathname)

    const isLoginPage = pathname.endsWith(LOGIN_PATH)
    const isClientNavigation = pathname !== entryPathname

    useEffect(() => {
        if (!isLoginPage) return
        const cleanUp = async () => {
            await clearSessionData()
            if (isClientNavigation) window.location.reload()
        }
        cleanUp()
    }, [isLoginPage, isClientNavigation])
}
