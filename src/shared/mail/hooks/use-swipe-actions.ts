'use client'

import { type PointerEvent, useRef, useState } from 'react'

const SWIPE_ACTIVATION_PX = 12
const SWIPE_COMMIT_PX = 80
const SWIPE_MAX_PX = 120

const getSwipeDirection = (offset: number) => {
    if (offset === 0) return null
    return offset > 0 ? 'right' : 'left'
}

export const resolveSwipeCommit = (offset: number, threshold: number) => {
    if (offset >= threshold) return 'right'
    if (offset <= -threshold) return 'left'
    return null
}

type UseSwipeActionsOptions = {
    onSwipeRight?: () => void
    onSwipeLeft?: () => void
    enabled?: boolean
    commitThreshold?: number
    maxOffset?: number
    activationThreshold?: number
}

export const useSwipeActions = ({
    onSwipeRight,
    onSwipeLeft,
    enabled = true,
    commitThreshold = SWIPE_COMMIT_PX,
    maxOffset = SWIPE_MAX_PX,
    activationThreshold = SWIPE_ACTIVATION_PX,
}: UseSwipeActionsOptions) => {
    const startRef = useRef<{ x: number; y: number } | null>(null)
    const activeRef = useRef(false)
    const offsetRef = useRef(0)
    const swipedRef = useRef(false)

    const [offset, setOffset] = useState(0)

    const updateOffset = (value: number) => {
        offsetRef.current = value
        setOffset(value)
    }

    const reset = () => {
        startRef.current = null
        activeRef.current = false
        updateOffset(0)
    }

    const onPointerDown = (e: PointerEvent) => {
        swipedRef.current = false
        if (!enabled || e.pointerType !== 'touch') return
        startRef.current = { x: e.clientX, y: e.clientY }
        activeRef.current = false
    }

    const onPointerMove = (e: PointerEvent) => {
        const start = startRef.current
        if (!start) return
        const dx = e.clientX - start.x
        const dy = e.clientY - start.y
        if (!activeRef.current) {
            if (Math.abs(dy) > activationThreshold && Math.abs(dy) >= Math.abs(dx)) {
                startRef.current = null
                return
            }
            if (Math.abs(dx) <= activationThreshold) return
            activeRef.current = true
        }
        updateOffset(Math.max(-maxOffset, Math.min(maxOffset, dx)))
    }

    const onPointerUp = () => {
        if (!activeRef.current) {
            if (startRef.current) reset()
            return
        }
        const committed = resolveSwipeCommit(offsetRef.current, commitThreshold)
        swipedRef.current = true
        if (committed === 'right') onSwipeRight?.()
        else if (committed === 'left') onSwipeLeft?.()
        reset()
    }

    const shouldIgnoreClick = () => {
        if (swipedRef.current) {
            swipedRef.current = false
            return true
        }
        return false
    }

    return {
        offset,
        direction: getSwipeDirection(offset),
        isCommitted: Math.abs(offset) >= commitThreshold,
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerLeave: onPointerUp,
        onPointerCancel: onPointerUp,
        shouldIgnoreClick,
    }
}
