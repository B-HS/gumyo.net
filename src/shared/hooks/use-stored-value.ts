'use client'

import { useSyncExternalStore } from 'react'

const CHANGE_EVENT_PREFIX = 'stored-value-change:'

const memoryValues = new Map<string, string>()

const toChangeEventName = (key: string) => `${CHANGE_EVENT_PREFIX}${key}`

export const notifyStoredValue = (key: string) => {
    window.dispatchEvent(new Event(toChangeEventName(key)))
}

export const subscribeStoredValue = (key: string, onChange: () => void) => {
    const handleStorage = (event: StorageEvent) => {
        if (event.key !== key && event.key !== null) return
        memoryValues.delete(key)
        onChange()
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener(toChangeEventName(key), onChange)

    return () => {
        window.removeEventListener('storage', handleStorage)
        window.removeEventListener(toChangeEventName(key), onChange)
    }
}

export const readStoredValue = (key: string) => {
    const memoryValue = memoryValues.get(key)
    if (memoryValue !== undefined) return memoryValue

    try {
        return window.localStorage.getItem(key)
    } catch {
        return null
    }
}

const storeValue = (key: string, value: string) => {
    try {
        window.localStorage.setItem(key, value)
        memoryValues.delete(key)
        return true
    } catch {
        memoryValues.set(key, value)
        return false
    }
}

/**
 * Returns `true` only when the value reached `localStorage`. Otherwise the value is kept in memory until the page is closed.
 */
export const writeStoredValue = (key: string, value: string) => {
    const isStored = storeValue(key, value)
    notifyStoredValue(key)
    return isStored
}

export const removeStoredValue = (key: string) => {
    memoryValues.delete(key)
    try {
        window.localStorage.removeItem(key)
    } catch {
        return
    } finally {
        notifyStoredValue(key)
    }
}

export const useStoredValue = (key: string, serverValue: string | null = null) =>
    useSyncExternalStore(
        (onChange) => subscribeStoredValue(key, onChange),
        () => readStoredValue(key),
        () => serverValue,
    )
