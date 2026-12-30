'use client'

import { useSyncExternalStore } from 'react'

const BLOCK_ID = /^#([\w-]{1,64})$/
const EVENTS = ['hashchange', 'popstate'] as const

const subscribe = (onChange: () => void) => {
    EVENTS.forEach((name) => window.addEventListener(name, onChange))
    return () => EVENTS.forEach((name) => window.removeEventListener(name, onChange))
}

const readBlockId = () => BLOCK_ID.exec(window.location.hash)?.[1] ?? null

/** The block of the memo that the address leads to, as in `/app/p/<memo>#<block>`. */
export const useAddressedBlock = () => useSyncExternalStore(subscribe, readBlockId, () => null)
