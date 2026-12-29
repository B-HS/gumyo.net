'use client'

import { type KeyboardEvent, type PointerEvent, useEffect, useEffectEvent, useRef } from 'react'
import { type MapView, moveMap, type Position, readPoint, projectPosition, zoomMap } from '@entities/memo/database/map'

type Point = { x: number; y: number }

type MapMovesOptions = {
    view: MapView
    /** Whether the wheel zooms by itself. Where the map stands in something that scrolls, it only does so with Ctrl or Command. */
    isWheelFree: boolean
    onMove: (view: MapView) => void
    /** Called with where the user has pressed, and not when they have dragged. */
    onPress?: (position: Position) => void
}

const KEY_STEP_PX = 80
const DRAG_START_PX = 4
const WHEEL_STEP = 100
const PINCH_STEP = 1.6
const MOVES: Readonly<Record<string, Point>> = {
    ArrowLeft: { x: -KEY_STEP_PX, y: 0 },
    ArrowRight: { x: KEY_STEP_PX, y: 0 },
    ArrowUp: { x: 0, y: -KEY_STEP_PX },
    ArrowDown: { x: 0, y: KEY_STEP_PX },
}
const ZOOMS: Readonly<Record<string, number>> = { '+': 1, '=': 1, '-': -1 }

const measureDistance = ([one, other]: readonly Point[]) => (one && other ? Math.hypot(one.x - other.x, one.y - other.y) : 0)

/** Moves a map with a pointer, two fingers, the wheel and the keyboard. */
export const useMapMoves = ({ view, isWheelFree, onMove, onPress }: MapMovesOptions) => {
    const mapRef = useRef<HTMLDivElement>(null)
    const pointersRef = useRef(new Map<number, Point>())
    const dragRef = useRef<{ start: Point; isMoved: boolean; pinch: number } | null>(null)
    const wheelRef = useRef(0)

    /** Measured from the center, like everything on the map. */
    const locate = ({ clientX, clientY }: Pick<globalThis.PointerEvent, 'clientX' | 'clientY'>): Point => {
        const box = mapRef.current?.getBoundingClientRect()
        return box === undefined ? { x: 0, y: 0 } : { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 }
    }

    const handleWheel = useEffectEvent((event: WheelEvent) => {
        if (!isWheelFree && !event.ctrlKey && !event.metaKey) return
        event.preventDefault()
        wheelRef.current += event.deltaY
        if (Math.abs(wheelRef.current) < WHEEL_STEP) return
        onMove(zoomMap(view, wheelRef.current > 0 ? -1 : 1, locate(event)))
        wheelRef.current = 0
    })

    useEffect(() => {
        const map = mapRef.current
        const listen = (event: WheelEvent) => handleWheel(event)
        map?.addEventListener('wheel', listen, { passive: false })
        return () => map?.removeEventListener('wheel', listen)
    }, [])

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return
        pointersRef.current.set(event.pointerId, locate(event))
        event.currentTarget.setPointerCapture?.(event.pointerId)
        dragRef.current = {
            start: locate(event),
            isMoved: pointersRef.current.size > 1,
            pinch: measureDistance([...pointersRef.current.values()]),
        }
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const former = pointersRef.current.get(event.pointerId)
        const drag = dragRef.current
        if (former === undefined || drag === null) return
        const point = locate(event)
        if (!drag.isMoved && Math.hypot(point.x - drag.start.x, point.y - drag.start.y) < DRAG_START_PX) return
        drag.isMoved = true
        pointersRef.current.set(event.pointerId, point)

        const pointers = [...pointersRef.current.values()]
        if (pointers.length === 1) {
            onMove(moveMap(view, { x: former.x - point.x, y: former.y - point.y }))
            return
        }
        const distance = measureDistance(pointers)
        const ratio = drag.pinch === 0 ? 1 : distance / drag.pinch
        if (ratio < PINCH_STEP && ratio > 1 / PINCH_STEP) return
        drag.pinch = distance
        onMove(zoomMap(view, ratio > 1 ? 1 : -1, { x: (pointers[0]!.x + pointers[1]!.x) / 2, y: (pointers[0]!.y + pointers[1]!.y) / 2 }))
    }

    const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
        const isKnown = pointersRef.current.delete(event.pointerId)
        if (!isKnown || pointersRef.current.size > 0) return
        const isPress = dragRef.current?.isMoved === false
        dragRef.current = null
        if (!isPress || onPress === undefined) return
        const { x, y } = locate(event)
        const middle = projectPosition(view.center, view.zoom)
        onPress(readPoint({ x: middle.x + x, y: middle.y + y }, view.zoom))
    }

    const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
        pointersRef.current.delete(event.pointerId)
        dragRef.current = null
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const move = MOVES[event.key]
        const steps = ZOOMS[event.key]
        const isOwn = event.target === event.currentTarget && !event.altKey && !event.ctrlKey && !event.metaKey
        if (!isOwn || (move === undefined && steps === undefined)) return
        event.preventDefault()
        onMove(move === undefined ? zoomMap(view, steps ?? 0) : moveMap(view, move))
    }

    return {
        mapRef,
        handlers: {
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: handlePointerUp,
            onPointerCancel: handlePointerCancel,
            onKeyDown: handleKeyDown,
        },
    }
}
