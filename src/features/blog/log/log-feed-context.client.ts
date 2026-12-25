'use client'

import { createContext } from 'react'
import type { LogEntry } from '@features/blog/log/log-entry.type'
import { LOG_PATH } from '@shared/blog/constants/log-path'

export type LogFeedStatus = 'idle' | 'loading' | 'error'

export type LogFeedValue = {
    appendedEntries: LogEntry[]
    status: LogFeedStatus
    hasMore: boolean
    loadedCount: number
    total: number
    nextPageHref: string
    oldestCreatedAt: string | null
    loadMore: () => Promise<void>
    removeEntry: (entryId: string) => void
    resetAppended: () => void
}

export const LogFeedContext = createContext<LogFeedValue>({
    appendedEntries: [],
    status: 'idle',
    hasMore: false,
    loadedCount: 0,
    total: 0,
    nextPageHref: LOG_PATH,
    oldestCreatedAt: null,
    loadMore: async () => undefined,
    removeEntry: () => undefined,
    resetAppended: () => undefined,
})
