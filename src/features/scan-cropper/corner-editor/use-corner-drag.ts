import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { clamp } from '@shared/lib/math'
import type { Point } from '@shared/lib/document-scan/geometry'

type CornerDragOptions = {
    imageWidth: number
    imageHeight: number
    points: readonly Point[]
    onChange: (points: Point[]) => void
}

type CanvasPointerEvent = PointerEvent<HTMLCanvasElement>

const HANDLE_HIT_RADIUS = 24
const NUDGE_STEP = 1
const FAST_NUDGE_STEP = 10
const PRIMARY_BUTTON = 0

const KEY_DELTAS: Partial<Record<string, Point>> = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
}

export const useCornerDrag = ({ imageWidth, imageHeight, points, onChange }: CornerDragOptions) => {
    const dragRef = useRef<{ index: number; pointerId: number } | null>(null)
    const pendingPointsRef = useRef<Point[] | null>(null)
    const frameRef = useRef<number | null>(null)
    const [activeIndex, setActiveIndex] = useState<number | null>(null)
    const [isDragging, setIsDragging] = useState(false)

    const movePoint = (targetIndex: number, { x, y }: Point) => {
        const nextPoint = { x: clamp(x, 0, Math.max(0, imageWidth - 1)), y: clamp(y, 0, Math.max(0, imageHeight - 1)) }

        return points.map((point, index) => (index === targetIndex ? nextPoint : point))
    }

    const flushPoints = () => {
        if (frameRef.current !== null) {
            window.cancelAnimationFrame(frameRef.current)
            frameRef.current = null
        }

        const pending = pendingPointsRef.current
        pendingPointsRef.current = null

        if (pending) {
            onChange(pending)
        }
    }

    const schedulePoints = (nextPoints: Point[]) => {
        pendingPointsRef.current = nextPoints
        frameRef.current ??= window.requestAnimationFrame(flushPoints)
    }

    const findHandle = ({ clientX, clientY, currentTarget }: CanvasPointerEvent) => {
        const rect = currentTarget.getBoundingClientRect()

        if (rect.width === 0 || rect.height === 0) {
            return null
        }

        const [closest] = points
            .map(({ x, y }, index) => ({
                index,
                distance: Math.hypot(clientX - rect.left - (x / imageWidth) * rect.width, clientY - rect.top - (y / imageHeight) * rect.height),
            }))
            .filter(({ distance }) => distance <= HANDLE_HIT_RADIUS)
            .toSorted((a, b) => a.distance - b.distance || b.index - a.index)

        return closest?.index ?? null
    }

    const handlePointerDown = (event: CanvasPointerEvent) => {
        if (dragRef.current || !event.isPrimary || event.button !== PRIMARY_BUTTON) {
            return
        }

        const index = findHandle(event)

        if (index === null) {
            return
        }

        event.preventDefault()
        dragRef.current = { index, pointerId: event.pointerId }
        setActiveIndex(index)
        setIsDragging(true)
        event.currentTarget.focus({ preventScroll: true })
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: CanvasPointerEvent) => {
        const canvas = event.currentTarget
        const drag = dragRef.current

        if (!drag) {
            canvas.style.cursor = findHandle(event) === null ? '' : 'grab'
            return
        }

        const rect = canvas.getBoundingClientRect()

        if (drag.pointerId !== event.pointerId || rect.width === 0 || rect.height === 0) {
            return
        }

        event.preventDefault()
        canvas.style.cursor = 'grabbing'
        schedulePoints(
            movePoint(drag.index, {
                x: ((event.clientX - rect.left) / rect.width) * imageWidth,
                y: ((event.clientY - rect.top) / rect.height) * imageHeight,
            }),
        )
    }

    const handlePointerEnd = (event: CanvasPointerEvent) => {
        if (dragRef.current?.pointerId !== event.pointerId) {
            return
        }

        const canvas = event.currentTarget
        dragRef.current = null
        flushPoints()
        setIsDragging(false)
        canvas.style.cursor = ''

        if (canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId)
        }
    }

    const handlePointerLeave = (event: CanvasPointerEvent) => {
        if (!dragRef.current) {
            event.currentTarget.style.cursor = ''
        }
    }

    const handleFocus = () => setActiveIndex((current) => current ?? 0)

    const handleKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
        if (activeIndex === null || isDragging) {
            return
        }

        if (event.key === 'Enter') {
            event.preventDefault()
            setActiveIndex((activeIndex + (event.shiftKey ? points.length - 1 : 1)) % points.length)
            return
        }

        const delta = KEY_DELTAS[event.key]

        if (!delta) {
            return
        }

        event.preventDefault()
        const step = event.shiftKey ? FAST_NUDGE_STEP : NUDGE_STEP
        const { x, y } = points[activeIndex]
        onChange(movePoint(activeIndex, { x: x + delta.x * step, y: y + delta.y * step }))
    }

    useEffect(
        () => () => {
            if (frameRef.current !== null) {
                window.cancelAnimationFrame(frameRef.current)
                frameRef.current = null
            }
        },
        [],
    )

    return {
        activeIndex,
        isDragging,
        canvasHandlers: {
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: handlePointerEnd,
            onPointerCancel: handlePointerEnd,
            onPointerLeave: handlePointerLeave,
            onFocus: handleFocus,
            onKeyDown: handleKeyDown,
        },
    }
}
