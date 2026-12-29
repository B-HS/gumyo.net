'use client'

import { type MouseEvent, type PointerEvent, useRef, useState } from 'react'
import { type BarChange, changeBar, createBarValues, type DateSource, type RowBar } from '@entities/memo/database/row-bars'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

type BarDrag = { pageId: string; change: BarChange }

const PRIMARY_BUTTON = 0

/**
 * Moves bars and their ends by whole days. `findDay` tells how many days from any fixed one a point is, or `null` where there is no day.
 * Fingers scroll instead, and have the menu of the row for this.
 */
export const useBarDrag = (dates: DateSource | null, findDay: (point: { x: number; y: number }) => number | null) => {
    const store = useMemoStore()
    const hasMovedRef = useRef(false)
    const [drag, setDrag] = useState<BarDrag | null>(null)

    const moveRow = (page: MemoPage, change: BarChange) => {
        const values = dates === null ? {} : createBarValues(page, dates, change)
        if (change.days !== 0 && Object.keys(values).length > 0) store.change({ type: 'value.set', pageId: page.id, values })
    }

    const startDrag = (event: PointerEvent<HTMLElement>, page: MemoPage, kind: BarChange['kind']) => {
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
            setDrag({ pageId: page.id, change: { kind, days: latest.days } })
        }
        const stop = () => {
            window.removeEventListener('pointermove', handleMove)
            window.removeEventListener('pointerup', handleEnd)
            window.removeEventListener('pointercancel', stop)
            setDrag(null)
        }
        const handleEnd = () => {
            stop()
            moveRow(page, { kind, days: latest.days })
        }
        window.addEventListener('pointermove', handleMove)
        window.addEventListener('pointerup', handleEnd)
        window.addEventListener('pointercancel', stop)
    }

    return {
        moveRow,
        startDrag,
        draggedId: drag?.pageId ?? null,
        /** Where the bar would be if it was let go now. */
        preview: <Bar extends RowBar>(bar: Bar): Bar => (drag?.pageId === bar.page.id ? changeBar(bar, drag.change) : bar),
        /** A press that has moved a bar does not open its row. */
        handleClickCapture: (event: MouseEvent) => {
            if (!hasMovedRef.current) return
            hasMovedRef.current = false
            event.preventDefault()
            event.stopPropagation()
        },
    }
}
