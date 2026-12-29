'use client'

import { type MouseEvent, type PointerEvent, useRef, useState } from 'react'
import { type BarChange, changeBar, type DayBar } from '@entities/memo/database/row-bars'

type DayDrag = { id: string; change: BarChange }

const PRIMARY_BUTTON = 0

/**
 * Moves bars and their ends by whole days. `findDay` tells how many days from any fixed one a point is, or `null` where there is no day.
 * Fingers scroll instead, and have a menu for this.
 */
export const useDayDrag = (findDay: (point: { x: number; y: number }) => number | null) => {
    const hasMovedRef = useRef(false)
    const [drag, setDrag] = useState<DayDrag | null>(null)

    const startDrag = (event: PointerEvent<HTMLElement>, id: string, kind: BarChange['kind'], onEnd: (change: BarChange) => void) => {
        hasMovedRef.current = false
        const first = findDay({ x: event.clientX, y: event.clientY })
        if (event.button !== PRIMARY_BUTTON || event.pointerType === 'touch' || first === null) return
        event.preventDefault()
        event.stopPropagation()
        const latest = { days: 0 }

        const handleMove = ({ clientX, clientY }: globalThis.PointerEvent) => {
            const day = findDay({ x: clientX, y: clientY })
            if (day === null || day - first === latest.days) return
            latest.days = day - first
            hasMovedRef.current = true
            setDrag({ id, change: { kind, days: latest.days } })
        }
        const stop = () => {
            window.removeEventListener('pointermove', handleMove)
            window.removeEventListener('pointerup', handleEnd)
            window.removeEventListener('pointercancel', stop)
            setDrag(null)
        }
        const handleEnd = () => {
            stop()
            onEnd({ kind, days: latest.days })
        }
        window.addEventListener('pointermove', handleMove)
        window.addEventListener('pointerup', handleEnd)
        window.addEventListener('pointercancel', stop)
    }

    return {
        startDrag,
        draggedId: drag?.id ?? null,
        /** Where the bar would be if it was let go now. */
        preview: <Bar extends DayBar>(id: string, bar: Bar): Bar => (drag?.id === id ? changeBar(bar, drag.change) : bar),
        /** A press that has moved a bar does not open it. */
        handleClickCapture: (event: MouseEvent) => {
            if (!hasMovedRef.current) return
            hasMovedRef.current = false
            event.preventDefault()
            event.stopPropagation()
        },
    }
}
