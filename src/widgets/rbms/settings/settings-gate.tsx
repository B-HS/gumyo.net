'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useEffect, useEffectEvent, useRef } from 'react'
import { useIsSameViewer, useSessionUser } from '@entities/rbms/auth/auth.query'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import { useRouter } from '@shared/i18n/navigation'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { removeViewerQueries } from '@shared/rbms/query/remove-viewer-queries'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

type SettingsGateProps = PropsWithChildren<{ user: SessionUser }>

/**
 * Takes the settings away once the browser is signed out, signed in as another user or has another game account, also from another tab.
 * While somebody is signed in, the page and the session are then read again, so the screen returns as soon as both name the same account.
 * The data that the server read has to be inside too, or going back would return it to the cache that was just cleared.
 */
export const SettingsGate: FC<SettingsGateProps> = ({ user, children }) => {
    const gateRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('pages.route.settings')
    const router = useRouter()
    const queryClient = useQueryClient()
    const { user: sessionUser } = useSessionUser()
    const isSameUser = useIsSameViewer(user.id)
    const contentRef = useFocusHandoff(() => () => gateRef.current)

    const isSameViewer = isSameUser && (sessionUser === null || sessionUser.loginId === user.loginId)
    const isReplaced = !isSameViewer && sessionUser !== null

    const readAgain = useEffectEvent(() => {
        removeViewerQueries(queryClient)
        void queryClient.invalidateQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION })
        router.refresh()
    })

    useEffect(() => {
        if (isReplaced) readAgain()
    }, [isReplaced, user.id, user.loginId, sessionUser?.id, sessionUser?.loginId])

    return (
        <div
            ref={gateRef}
            data-slot='settings-gate'
            role='group'
            aria-label={t('title')}
            tabIndex={-1}
            className='flex min-w-0 flex-1 flex-col focus-visible:-outline-offset-1'>
            {isReplaced && <ListSkeleton label={t('loading')} />}
            {isSameViewer && (
                <div ref={contentRef} className='contents'>
                    {children}
                </div>
            )}
        </div>
    )
}
