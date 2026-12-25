'use client'

import { z } from 'zod'
import { readStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { RECENT_SEARCHES_STORAGE_KEY } from '@shared/mail/lib/clear-session-data'

const MAX_RECENT_SEARCHES = 5

const storedItemsSchema = z.array(z.unknown())

const parseRecentSearches = (stored: string | null) => {
    if (!stored) return []
    try {
        return storedItemsSchema
            .parse(JSON.parse(stored))
            .filter((item) => typeof item === 'string')
            .slice(0, MAX_RECENT_SEARCHES)
    } catch {
        return []
    }
}

const readRecentSearches = () => parseRecentSearches(readStoredValue(RECENT_SEARCHES_STORAGE_KEY))

const writeRecentSearches = (items: string[]) => writeStoredValue(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(items))

const add = (query: string) => {
    const trimmed = query.trim()
    if (!trimmed) return
    writeRecentSearches([trimmed, ...readRecentSearches().filter((item) => item !== trimmed)].slice(0, MAX_RECENT_SEARCHES))
}

const remove = (query: string) => writeRecentSearches(readRecentSearches().filter((item) => item !== query))

const clear = () => writeRecentSearches([])

/** Recent searches of this device, newest first. Signing out removes them. */
export const useRecentSearches = () => ({
    recentSearches: parseRecentSearches(useStoredValue(RECENT_SEARCHES_STORAGE_KEY)),
    add,
    remove,
    clear,
})
