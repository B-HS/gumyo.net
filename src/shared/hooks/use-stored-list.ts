'use client'

import { readStoredValue, useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const NOTHING: readonly string[] = []

const parseList = (stored: string | null): readonly string[] => {
    if (stored === null) return NOTHING
    try {
        const list: unknown = JSON.parse(stored)
        return Array.isArray(list) ? list.filter((item) => typeof item === 'string') : NOTHING
    } catch {
        return NOTHING
    }
}

export const readStoredList = (key: string) => parseList(readStoredValue(key))

export const writeStoredList = (key: string, list: readonly string[]) => void writeStoredValue(key, JSON.stringify(list))

/** Words that this browser keeps, in their order. Before hydration there are none. */
export const useStoredList = (key: string) => parseList(useStoredValue(key))
