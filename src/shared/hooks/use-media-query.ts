'use client'

import { useSyncExternalStore } from 'react'
import { MOBILE_MEDIA_QUERY } from '@shared/constants/media-query'

export const useMediaQuery = (query: string) =>
    useSyncExternalStore(
        (onChange) => {
            const mediaQueryList = window.matchMedia(query)
            mediaQueryList.addEventListener('change', onChange)
            return () => mediaQueryList.removeEventListener('change', onChange)
        },
        () => window.matchMedia(query).matches,
        () => false,
    )

export const useIsMobile = () => useMediaQuery(MOBILE_MEDIA_QUERY)
