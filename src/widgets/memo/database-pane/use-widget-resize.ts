'use client'

import { type PointerEvent, useState } from 'react'
import { DASHBOARD_COLUMNS, MIN_WIDTH } from '@entities/memo/database/dashboard'

type Pull = { pointerId: number; startX: number; startWidth: number; columnPx: number; width: number }

/** Lets the pointer pull the edge of a widget, one column at a time. Nothing is saved before it lets go. */
export const useWidgetResize = (width: number, onResize: (width: number) => void) => {
    const [pull, setPull] = useState<Pull | null>(null)

    const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
        const row = event.currentTarget.closest('[data-slot=dashboard-row]')
        if (event.button !== 0 || row === null) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        setPull({
            pointerId: event.pointerId,
            startX: event.clientX,
            startWidth: width,
            columnPx: row.getBoundingClientRect().width / DASHBOARD_COLUMNS,
            width,
        })
    }

    const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
        if (pull === null || event.pointerId !== pull.pointerId || pull.columnPx === 0) return
        const next = pull.startWidth + Math.round((event.clientX - pull.startX) / pull.columnPx)
        setPull({ ...pull, width: Math.min(DASHBOARD_COLUMNS, Math.max(MIN_WIDTH, next)) })
    }

    const handlePointerUp = () => {
        if (pull !== null && pull.width !== width) onResize(pull.width)
        setPull(null)
    }

    return {
        width: pull?.width ?? width,
        isPulled: pull !== null,
        handlers: {
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: handlePointerUp,
            onPointerCancel: () => setPull(null),
        },
    }
}
