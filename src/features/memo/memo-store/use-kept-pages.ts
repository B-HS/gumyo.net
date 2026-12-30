'use client'

import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { readStoredList, useStoredList, writeStoredList } from '@shared/hooks/use-stored-list'
import { KEPT_PAGES_KEY } from '@shared/memo/constants/device-key'

/** What the user wants on this device even without a connection: memos, and folders and databases with all that is in them. */
export const useKeptPages = () => {
    const store = useMemoStore()
    const keptIds = useStoredList(KEPT_PAGES_KEY)

    /** What is missing comes one after the other once the device is up to date. */
    const keep = (pageId: string) => {
        writeStoredList(KEPT_PAGES_KEY, [...new Set([...readStoredList(KEPT_PAGES_KEY), pageId])])
        void store.sync()
    }

    const release = (pageId: string) =>
        writeStoredList(
            KEPT_PAGES_KEY,
            readStoredList(KEPT_PAGES_KEY).filter((id) => id !== pageId),
        )

    return { keptIds, keep, release }
}
