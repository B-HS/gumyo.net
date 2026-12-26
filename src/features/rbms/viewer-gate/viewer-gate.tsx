'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, type PropsWithChildren, type ReactNode, useEffect, useEffectEvent } from 'react'
import { useIsSameViewer } from '@entities/rbms/auth/auth.query'
import { useRouter } from '@shared/i18n/navigation'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'

export type ViewerGateProps = PropsWithChildren<{
    /** The user whom the server drew the page for. */
    userId: string
    /** The game account whose data the page shows. */
    loginId: string
    /** Takes the place of the content until the page was read again. */
    fallback?: ReactNode
}>

/**
 * Takes the data of a player off the screen once the browser is signed out, signed in as another user or has another game account, also from another tab.
 * The page is then read again, which opens the sign-in page or the data of whoever is there now. A session that cannot be read changes nothing.
 * The data is forgotten here too, because the session query knows no previous user when its first answer is already another one.
 * What the server read has to be inside as well, or it would return to the cache that was just cleared.
 */
export const ViewerGate: FC<ViewerGateProps> = ({ userId, loginId, fallback = null, children }) => {
    const router = useRouter()
    const queryClient = useQueryClient()
    const isSameViewer = useIsSameViewer(userId, loginId)
    const readAgain = useEffectEvent(() => {
        removeViewerQueries(queryClient)
        router.refresh()
    })

    useEffect(() => {
        if (!isSameViewer) readAgain()
    }, [isSameViewer])

    return isSameViewer ? children : fallback
}
