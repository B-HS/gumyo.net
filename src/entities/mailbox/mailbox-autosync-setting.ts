'use client'

import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

export const AUTOSYNC_STORAGE_KEY = 'mail-autosync-interval-min'
export const AUTOSYNC_OPTIONS = ['off', '1', '2', '5', '15'] as const
type AutosyncOption = (typeof AUTOSYNC_OPTIONS)[number]

const DEFAULT_OPTION: AutosyncOption = '2'
const MS_PER_MINUTE = 60_000

/** Returns how often the visitor wants new mail. An unknown stored value counts as the default. */
export const useAutosyncOption = (): AutosyncOption => {
    const stored = useStoredValue(AUTOSYNC_STORAGE_KEY)
    return AUTOSYNC_OPTIONS.find((option) => option === stored) ?? DEFAULT_OPTION
}

export const setAutosyncOption = (option: AutosyncOption) => {
    writeStoredValue(AUTOSYNC_STORAGE_KEY, option)
}

/** Returns 0 for `off`. */
export const getAutosyncIntervalMs = (option: AutosyncOption) => (option === 'off' ? 0 : Number(option) * MS_PER_MINUTE)
