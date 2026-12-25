'use client'

import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { useMediaQuery } from '@shared/hooks/use-media-query'

const COMPACT_MEDIA_QUERY = '(max-width: 1023px)'

export const useIsCompact = () => useMediaQuery(COMPACT_MEDIA_QUERY)

/** Same as `useIsCompact`, but `undefined` on the server and while React hydrates, when the width is not known yet. */
export const useIsCompactResolved = () => {
    const isHydrated = useIsHydrated()
    const isCompact = useIsCompact()

    return isHydrated ? isCompact : undefined
}
