'use client'

import { useEffect, useEffectEvent, useRef } from 'react'
import type { StartPage } from '@entities/memo/settings/settings.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { readStoredList } from '@shared/hooks/use-stored-list'
import { RECENT_PAGES_KEY } from '@shared/memo/constants/device-key'
import { APP_PATH, HOME_PATH, LIBRARY_PATH } from '@shared/memo/constants/site'
import { createBlockHref, createListHref } from '@shared/memo/lib/memo-route'

/** Opens the screen that the user wants first, when the app was opened without saying what. Going back to the first address later stays there. */
export const useStartPage = () => {
    const isDoneRef = useRef(false)
    const { status, isComplete, settings } = useMemoState()
    /** Before everything is here, the settings may not be either. */
    const isKnown = isComplete || status === 'failed'

    const findHref = (startPage: StartPage | undefined) => {
        if (startPage === 'home') return HOME_PATH
        if (startPage === 'library') return LIBRARY_PATH
        if (startPage === 'calendar') return createListHref({ type: 'calendar', day: null, event: null })
        const [lastId] = startPage === 'last' ? readStoredList(RECENT_PAGES_KEY) : []
        return lastId === undefined ? null : createBlockHref(lastId, null)
    }

    const start = useEffectEvent(() => {
        const href = findHref(settings.client.startPage)
        if (href !== null) openHref(href, 'replaceState')
    })

    useEffect(() => {
        if (isDoneRef.current || (!isKnown && window.location.pathname === APP_PATH)) return
        isDoneRef.current = true
        if (window.location.pathname === APP_PATH && window.location.search === '') start()
    }, [isKnown])
}
