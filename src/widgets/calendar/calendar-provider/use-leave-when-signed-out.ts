'use client'

import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { isSessionEnded } from '@shared/api/api-error'
import { createLoginHref } from '@shared/lib/login-path'

const CALENDAR_PATH = '/calendar'

/** Returns a function that goes to the login page once when a request failed because the session is over, and tells whether it was that failure. */
export const useLeaveWhenSignedOut = () => {
    const hasLeftRef = useRef(false)
    const router = useRouter()

    return (error: unknown) => {
        if (!isSessionEnded(error)) return false
        if (hasLeftRef.current) return true

        hasLeftRef.current = true
        router.replace(createLoginHref(CALENDAR_PATH))
        return true
    }
}
