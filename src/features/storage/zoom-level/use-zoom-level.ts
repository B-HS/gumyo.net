'use client'

import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const ZOOM_LEVELS = [1, 2, 3, 4, 5] as const

export type ZoomLevel = (typeof ZOOM_LEVELS)[number]

const STORAGE_KEY = 'storage-zoom-level'
const DEFAULT_ZOOM_LEVEL: ZoomLevel = 3

export const useZoomLevel = () => {
    const storedValue = useStoredValue(STORAGE_KEY)
    const zoomLevel = ZOOM_LEVELS.find((level) => String(level) === storedValue) ?? DEFAULT_ZOOM_LEVEL

    const setZoomLevel = (level: ZoomLevel) => {
        writeStoredValue(STORAGE_KEY, String(level))
    }

    return { zoomLevel, setZoomLevel, isMin: zoomLevel === ZOOM_LEVELS[0], isMax: zoomLevel === ZOOM_LEVELS.at(-1) }
}
