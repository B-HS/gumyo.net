'use client'

import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

export const MOTION_PREFERENCE_STORAGE_KEY = 'trip-motion'
export const MOTION_PREFERENCES = ['full', 'reduced'] as const
export type MotionPreference = (typeof MOTION_PREFERENCES)[number]

const DEFAULT_MOTION_PREFERENCE: MotionPreference = 'full'

export const setMotionPreference = (preference: MotionPreference) => writeStoredValue(MOTION_PREFERENCE_STORAGE_KEY, preference)

export const useMotionPreference = () => {
    const stored = useStoredValue(MOTION_PREFERENCE_STORAGE_KEY)
    return MOTION_PREFERENCES.find((preference) => preference === stored) ?? DEFAULT_MOTION_PREFERENCE
}

export const useReducedMotionPreference = () => useMotionPreference() === 'reduced'
