'use client'

import { useSyncExternalStore } from 'react'
import { isMacPlatform } from '@shared/lib/is-mac-platform'

const subscribeToNothing = () => () => undefined

export const useIsMacPlatform = () => useSyncExternalStore(subscribeToNothing, isMacPlatform, () => true)
