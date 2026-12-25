'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { parseAnonymousPreferences } from '@entities/iidx-rank/preferences/anonymous-preferences.dto'
import { type DisplayPreferencesInput, DisplayPreferencesInputSchema } from '@entities/iidx-rank/preferences/preferences.dto'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { notifyStoredValue, subscribeStoredValue } from '@shared/hooks/use-stored-value'
import { ANONYMOUS_PREFERENCES_MAX_AGE_SECONDS, DEFAULT_DISPLAY_PREFERENCES } from '@shared/iidx-rank/constants/display'
import { ANONYMOUS_PREFERENCES_COOKIE_NAME, ANONYMOUS_PREFERENCES_STORAGE_KEY } from '@shared/iidx-rank/constants/site'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'

const COOKIE_PREFIX = `${ANONYMOUS_PREFERENCES_COOKIE_NAME}=`

const readCookie = () => {
    try {
        const cookie = document.cookie.split('; ').find((item) => item.startsWith(COOKIE_PREFIX))
        return cookie ? decodeURIComponent(cookie.slice(COOKIE_PREFIX.length)) : null
    } catch {
        return null
    }
}

const readStorage = () => {
    try {
        return window.localStorage.getItem(ANONYMOUS_PREFERENCES_STORAGE_KEY)
    } catch {
        return null
    }
}

const writeCookie = (value: string) => {
    try {
        writeBrowserCookie(ANONYMOUS_PREFERENCES_COOKIE_NAME, value, ANONYMOUS_PREFERENCES_MAX_AGE_SECONDS)
        return readCookie() === value
    } catch {
        return false
    }
}

const writeStorage = (value: string) => {
    try {
        window.localStorage.setItem(ANONYMOUS_PREFERENCES_STORAGE_KEY, value)
        return true
    } catch {
        return false
    }
}

const readSnapshot = () => [readCookie(), readStorage()].find((value) => parseAnonymousPreferences(value) !== null) ?? null

const subscribe = (onChange: () => void) => subscribeStoredValue(ANONYMOUS_PREFERENCES_STORAGE_KEY, onChange)

const restoreCookie = () => {
    if (parseAnonymousPreferences(readCookie())) return

    const stored = readStorage()
    if (stored && parseAnonymousPreferences(stored)) writeCookie(stored)
}

export const useAnonymousPreferences = (initialPreferences: DisplayPreferencesInput | null) => {
    const initialSnapshot = initialPreferences ? JSON.stringify(initialPreferences) : null
    const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => initialSnapshot)
    const isHydrated = useIsHydrated()

    useEffect(restoreCookie, [])

    return { preferences: parseAnonymousPreferences(snapshot) ?? DEFAULT_DISPLAY_PREFERENCES, isReady: initialPreferences !== null || isHydrated }
}

/** Returns `true` when the cookie or `localStorage` kept the value. */
export const saveAnonymousPreferences = (input: DisplayPreferencesInput) => {
    const value = JSON.stringify(DisplayPreferencesInputSchema.parse(input))
    const results = [writeStorage(value), writeCookie(value)]
    notifyStoredValue(ANONYMOUS_PREFERENCES_STORAGE_KEY)

    return results.includes(true)
}
