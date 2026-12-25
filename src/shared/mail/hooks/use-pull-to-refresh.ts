'use client'

import { type PointerEvent, type RefObject, useRef, useState } from 'react'

const PULL_TRIGGER_PX = 64
const PULL_MAX_PX = 96
const PULL_RESISTANCE = 0.5

export const shouldTriggerRefresh = (pullDistance: number, threshold: number) => pullDistance >= threshold

type UsePullToRefreshOptions<T extends HTMLElement> = {
    scrollRef: RefObject<T | null>
    onRefresh: () => void | Promise<void>
    enabled?: boolean
    triggerThreshold?: number
    maxDistance?: number
    resistance?: number
}

export const usePullToRefresh = <T extends HTMLElement>({
    scrollRef,
    onRefresh,
    enabled = true,
    triggerThreshold = PULL_TRIGGER_PX,
    maxDistance = PULL_MAX_PX,
    resistance = PULL_RESISTANCE,
}: UsePullToRefreshOptions<T>) => {
    const startYRef = useRef<number | null>(null)
    const distanceRef = useRef(0)

    const [pullDistance, setPullDistance] = useState(0)
    const [isRefreshing, setIsRefreshing] = useState(false)

    const setDistance = (value: number) => {
        distanceRef.current = value
        setPullDistance(value)
    }

    const isAtTop = () => (scrollRef.current?.scrollTop ?? 0) <= 0

    const onPointerDown = (e: PointerEvent) => {
        if (!enabled || e.pointerType !== 'touch' || isRefreshing) return
        startYRef.current = isAtTop() ? e.clientY : null
    }

    const onPointerMove = (e: PointerEvent) => {
        if (startYRef.current === null) return
        if (!isAtTop()) {
            startYRef.current = null
            if (distanceRef.current !== 0) setDistance(0)
            return
        }
        const delta = e.clientY - startYRef.current
        if (delta <= 0) {
            if (distanceRef.current !== 0) setDistance(0)
            return
        }
        setDistance(Math.min(maxDistance, delta * resistance))
    }

    const onPointerUp = () => {
        if (startYRef.current === null) return
        startYRef.current = null
        if (!isRefreshing && shouldTriggerRefresh(distanceRef.current, triggerThreshold)) {
            setIsRefreshing(true)
            setDistance(triggerThreshold)
            Promise.resolve(onRefresh()).finally(() => {
                setIsRefreshing(false)
                setDistance(0)
            })
            return
        }
        setDistance(0)
    }

    return {
        pullDistance,
        isRefreshing,
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerLeave: onPointerUp,
        onPointerCancel: onPointerUp,
    }
}
