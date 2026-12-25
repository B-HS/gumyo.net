'use client'

import { useSyncExternalStore } from 'react'

const subscribeToNothing = () => () => undefined

/**
 * Returns `false` on the server and while React hydrates the server HTML, then `true`.
 */
export const useIsHydrated = () =>
    useSyncExternalStore(
        subscribeToNothing,
        () => true,
        () => false,
    )
