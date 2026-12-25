'use client'

import { useEffect, useEffectEvent } from 'react'
import { isUnauthorizedError } from '@entities/drive/drive.error'
import { useGoToLogin } from '@widgets/storage/workspace-data/use-go-to-login'

/** Opens the login page once when one of the queries of the screen was refused because the login has ended. */
export const useLoginRedirect = (errors: readonly (Error | null)[]) => {
    const goToLogin = useEffectEvent(useGoToLogin())
    const isLoginEnded = errors.some(isUnauthorizedError)

    useEffect(() => {
        if (isLoginEnded) goToLogin()
    }, [isLoginEnded])
}
