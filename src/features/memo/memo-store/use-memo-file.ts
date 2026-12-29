'use client'

import { useSyncExternalStore } from 'react'
import { INITIAL_FILE } from '@entities/memo/sync/file-store'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** A file of a memo with an address that shows it. Nothing is read while `isNeeded` is `false`. */
export const useMemoFile = (id: string, isNeeded: boolean) => {
    const { files } = useMemoStore()
    return useSyncExternalStore(
        (onChange) => (isNeeded ? files.subscribe(id, onChange) : () => undefined),
        () => (isNeeded ? files.getFile(id) : INITIAL_FILE),
        () => INITIAL_FILE,
    )
}
