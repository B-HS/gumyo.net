'use client'

import { useSyncExternalStore } from 'react'
import { toDateOnly } from '@shared/lib/date-only'

const subscribeToNothing = () => () => undefined

/**
 * Returns today as `YYYY-MM-DD` in the browser's time zone, and `null` on the server and during hydration.
 */
export const useToday = () =>
    useSyncExternalStore(
        subscribeToNothing,
        () => toDateOnly(new Date()),
        () => null,
    )
