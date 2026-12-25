'use client'

import { useEffect } from 'react'
import { useViewer } from '@entities/auth/session.query'

/** Loads the document again when another user has signed in, because what is shown belongs to `userId`. */
export const useReloadOnViewerChange = (userId: string) => {
    const { user } = useViewer()
    const isOtherUser = user !== null && user.id !== userId

    useEffect(() => {
        if (isOtherUser) window.location.reload()
    }, [isOtherUser])
}
