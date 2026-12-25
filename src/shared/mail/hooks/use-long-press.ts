'use client'

import { type PointerEvent, useRef } from 'react'

const LONG_PRESS_DELAY = 500
const MOVE_CANCEL_THRESHOLD = 10

type UseLongPressOptions = {
    onLongPress: () => void
    delay?: number
    moveThreshold?: number
}

export const useLongPress = ({ onLongPress, delay = LONG_PRESS_DELAY, moveThreshold = MOVE_CANCEL_THRESHOLD }: UseLongPressOptions) => {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const isLongPressRef = useRef(false)
    const startPointRef = useRef<{ x: number; y: number } | null>(null)

    const clear = () => {
        if (timerRef.current) {
            clearTimeout(timerRef.current)
            timerRef.current = null
        }
    }

    const onPointerDown = (e?: PointerEvent) => {
        clear()
        isLongPressRef.current = false
        startPointRef.current = e ? { x: e.clientX, y: e.clientY } : null
        timerRef.current = setTimeout(() => {
            isLongPressRef.current = true
            onLongPress()
        }, delay)
    }

    const onPointerMove = (e: PointerEvent) => {
        const start = startPointRef.current
        if (!start) return
        if (Math.abs(e.clientX - start.x) > moveThreshold || Math.abs(e.clientY - start.y) > moveThreshold) {
            clear()
        }
    }

    const onPointerUp = () => {
        clear()
    }

    const shouldIgnoreClick = () => {
        if (isLongPressRef.current) {
            isLongPressRef.current = false
            return true
        }
        return false
    }

    return {
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerLeave: onPointerUp,
        onPointerCancel: onPointerUp,
        shouldIgnoreClick,
    }
}
