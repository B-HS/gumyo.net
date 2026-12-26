'use client'

import { type FC, type PropsWithChildren, useEffect, useEffectEvent } from 'react'
import { useIsSameViewer } from '@entities/rbms/auth/auth.query'
import { useRouter } from '@shared/i18n/navigation'
import { HomeSkeleton } from '@widgets/rbms/home/home-skeleton'

type MemberViewerBoundaryProps = PropsWithChildren<{ userId: string; loginId: string }>

/**
 * Takes the dashboard away once the browser is signed out, signed in as another user or has another game account, also from another tab.
 * The page is then read again, which draws the home of whoever is there now.
 * The data that the server read has to be inside too, or it would return to the cache that was just cleared.
 */
export const MemberViewerBoundary: FC<MemberViewerBoundaryProps> = ({ userId, loginId, children }) => {
    const router = useRouter()
    const isSameViewer = useIsSameViewer(userId, loginId)
    const readAgain = useEffectEvent(() => router.refresh())

    useEffect(() => {
        if (!isSameViewer) readAgain()
    }, [isSameViewer])

    return isSameViewer ? children : <HomeSkeleton />
}
