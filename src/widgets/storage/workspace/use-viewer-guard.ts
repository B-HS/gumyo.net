'use client'

import { useEffect, useEffectEvent } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { useReloadOnViewerChange } from '@entities/auth/use-reload-on-viewer-change'
import { useGoToLogin } from '@widgets/storage/workspace-data/use-go-to-login'

/** Leaves the screen when the login ends or another user has signed in. */
export const useViewerGuard = (userId: string) => {
    const isGuest = useViewer().status === 'guest'
    const goToLogin = useEffectEvent(useGoToLogin())
    useReloadOnViewerChange(userId)

    useEffect(() => {
        if (isGuest) goToLogin()
    }, [isGuest])
}
