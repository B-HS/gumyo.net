import { useSyncExternalStore } from 'react'
import { MOBILE_MEDIA_QUERY } from '@shared/constant/breakpoint'

export const useMediaQuery = (query: string) => {
    const subscribe = (callback: () => void) => {
        const mql = window.matchMedia(query)
        mql.addEventListener('change', callback)
        return () => mql.removeEventListener('change', callback)
    }

    const getSnapshot = () => window.matchMedia(query).matches
    const getServerSnapshot = () => false

    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export const useIsMobile = () => useMediaQuery(MOBILE_MEDIA_QUERY)
