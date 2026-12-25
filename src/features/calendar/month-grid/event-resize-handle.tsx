'use client'

import type { FC } from 'react'
import { useDraggable } from '@dnd-kit/core'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { EventDragData, ResizeEdge } from '@features/calendar/month-grid/month-grid.type'
import { cn } from '@sharpening/core/lib/cn'

type EventResizeHandleProps = { event: CalendarOccurrence; edge: ResizeEdge; lane: number }

/**
 * Resizes an occurrence by one edge. Place it next to the bar, never inside it, in a positioned parent that has the `group` class.
 * It is hidden from assistive technology, because the edit form changes the same dates.
 */
export const EventResizeHandle: FC<EventResizeHandleProps> = ({ event, edge, lane }) => {
    const { setNodeRef, listeners } = useDraggable({
        id: `resize-${edge}-${event.occurrenceId}`,
        data: { type: 'resize', event, edge, lane } satisfies EventDragData,
    })

    return (
        <div
            ref={setNodeRef}
            {...listeners}
            aria-hidden='true'
            data-slot='event-resize-handle'
            data-edge={edge}
            className={cn(
                'pointer-events-auto absolute inset-y-0 z-20 w-2 cursor-ew-resize touch-manipulation opacity-0 transition-opacity select-none group-hover:opacity-50 hover:opacity-100',
                edge === 'start' ? 'inset-s-0' : 'inset-e-0',
            )}>
            <span className={cn('absolute inset-y-0 my-auto h-3 w-px bg-foreground/70', edge === 'start' ? 'inset-s-0.5' : 'inset-e-0.5')} />
        </div>
    )
}
