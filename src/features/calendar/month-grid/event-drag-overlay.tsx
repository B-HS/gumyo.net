'use client'

import type { FC } from 'react'
import { DragOverlay } from '@dnd-kit/core'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { EVENT_HEIGHT_PX, EVENT_TINT_OPACITY_CLASS } from '@features/calendar/month-grid/month-grid.constant'
import type { resolveGroupColor } from '@shared/constants/event-color'
import { cn } from '@sharpening/core/lib/cn'

type EventDragOverlayProps = { event: CalendarOccurrence | null; color: ReturnType<typeof resolveGroupColor> }

/** Follows the pointer while an occurrence is moved. Keep it mounted inside the `DndContext` and pass `null` when nothing is moved. */
export const EventDragOverlay: FC<EventDragOverlayProps> = ({ event, color }) => (
    <DragOverlay dropAnimation={null}>
        {event && (
            <div
                data-slot='event-drag-overlay'
                className='relative isolate flex min-w-30 cursor-grabbing items-center overflow-hidden rounded-[var(--sp-radius-control)] border border-border bg-popover ps-2.5 pe-1.5 text-xs font-medium text-foreground'
                style={{ height: EVENT_HEIGHT_PX }}>
                <span aria-hidden='true' className={cn('pointer-events-none absolute inset-0 -z-10', EVENT_TINT_OPACITY_CLASS, color)} />
                <span aria-hidden='true' className={cn('pointer-events-none absolute inset-y-0 inset-s-0 w-1', color)} />
                <span className='truncate'>{event.title}</span>
            </div>
        )}
    </DragOverlay>
)
