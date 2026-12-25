'use client'

import { useEffect, useEffectEvent } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { useGoToLogin } from '@widgets/storage/workspace-data/use-go-to-login'

/** Leaves the screen when the login ends, and loads the document again when another user has signed in, because what is shown belongs to `userId`. */
export const useViewerGuard = (userId: string) => {
    const { status, user } = useViewer()
    const goToLogin = useEffectEvent(useGoToLogin())
    const isGuest = status === 'guest'
    const isOtherUser = user !== null && user.id !== userId

    useEffect(() => {
        if (isGuest) goToLogin()
    }, [isGuest])

    useEffect(() => {
        if (isOtherUser) window.location.reload()
    }, [isOtherUser])
}
