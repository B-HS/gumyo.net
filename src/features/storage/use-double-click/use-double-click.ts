'use client'

import { useEffect, useRef } from 'react'

type UseDoubleClickOptions = {
    onSingleClick?: () => void
    onDeferredSingleClick?: () => void
    onDoubleClick?: () => void
    gap?: number
}

export const DOUBLE_CLICK_GAP_MS = 250

/** Calls `onSingleClick` at once and `onDeferredSingleClick` only when no second click follows within `gap` milliseconds. */
export const useDoubleClick = ({ onSingleClick, onDeferredSingleClick, onDoubleClick, gap = DOUBLE_CLICK_GAP_MS }: UseDoubleClickOptions) => {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const handleClick = () => {
        if (timerRef.current !== null) {
            clearTimeout(timerRef.current)
            timerRef.current = null
            onDoubleClick?.()
            return
        }

        onSingleClick?.()
        timerRef.current = setTimeout(() => {
            timerRef.current = null
            onDeferredSingleClick?.()
        }, gap)
    }

    useEffect(
        () => () => {
            if (timerRef.current !== null) clearTimeout(timerRef.current)
        },
        [],
    )

    return { onClick: handleClick }
}
