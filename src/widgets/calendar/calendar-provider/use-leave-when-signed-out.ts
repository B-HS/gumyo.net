'use client'

import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { isApiError } from '@shared/api/api-error'
import { createLoginHref } from '@shared/lib/login-path'

const CALENDAR_PATH = '/calendar'
const SIGNED_OUT_CODE = 'UNAUTHORIZED'

/**
 * Returns a function that goes to the login page once when a request failed because the session is over, and tells whether it was that failure.
 * It looks at the code and not at the status, because a refused AI credential is a 401 too.
 */
export const useLeaveWhenSignedOut = () => {
    const hasLeftRef = useRef(false)
    const router = useRouter()

    return (error: unknown) => {
        if (!isApiError(error) || error.code !== SIGNED_OUT_CODE) return false
        if (hasLeftRef.current) return true

        hasLeftRef.current = true
        router.replace(createLoginHref(CALENDAR_PATH))
        return true
    }
}
