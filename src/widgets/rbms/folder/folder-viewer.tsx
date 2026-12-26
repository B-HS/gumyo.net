'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, type PropsWithChildren, useEffect, useEffectEvent } from 'react'
import { useIsSameViewer } from '@entities/rbms/auth/auth.query'
import { useRouter } from '@shared/i18n/navigation'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'

type FolderViewerProps = PropsWithChildren<{ userId: string }>

/**
 * Draws the folders only while the browser is signed in as the user whom the server read them for.
 * Once that changes, also in another tab, the page is read again, which opens the sign-in page or the folders of the new user.
 * The folders are forgotten here too, because the session query knows no previous user when its first answer is already another one.
 */
export const FolderViewer: FC<FolderViewerProps> = ({ userId, children }) => {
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
