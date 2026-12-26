'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, type PropsWithChildren, useEffect, useEffectEvent } from 'react'
import { useIsSameViewer } from '@entities/rbms/auth/auth.query'
import { useRouter } from '@shared/i18n/navigation'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'

export type AiViewerGateProps = PropsWithChildren<{
    /** The user whom the server drew the page for. */
    userId: string
}>

/**
 * Takes the data of the player off the screen once the browser is signed out or signed in as someone else, also from another tab.
 * The page is then read again, which opens the sign-in page or the data of the new user. A session that cannot be read changes nothing.
 * The data is forgotten here too, because the session query knows no previous user when its first answer is already another one.
 */
export const AiViewerGate: FC<AiViewerGateProps> = ({ userId, children }) => {
    const router = useRouter()
    const queryClient = useQueryClient()
    const isSameViewer = useIsSameViewer(userId)
    const readAgain = useEffectEvent(() => {
        removeViewerQueries(queryClient)
        router.refresh()
    })

    useEffect(() => {
        if (!isSameViewer) readAgain()
    }, [isSameViewer])

    return isSameViewer ? children : null
}
