'use client'

import type { FC, MouseEvent } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { EventMenu } from '@features/calendar/event-menu/event-menu'
import { EventResizeHandle } from '@features/calendar/month-grid/event-resize-handle'
import { COLUMN_WIDTH_PERCENT, EVENT_GAP_PX, EVENT_HEIGHT_PX, EVENT_TINT_OPACITY_CLASS } from '@features/calendar/month-grid/month-grid.constant'
import type { EventDragData, EventLayout } from '@features/calendar/month-grid/month-grid.type'
import { getOccurrenceColor } from '@features/calendar/month-grid/occurrence-color'
import { cn } from '@sharpening/core/lib/cn'

type EventBarProps = { layout: EventLayout; weekIndex: number }

const BAR_ROLE_DESCRIPTION = '끌 수 있는 일정'
const PRIMARY_BUTTON = 0

export const EventBar: FC<EventBarProps> = ({ layout: { event, startCol, span, lane, isStart, isEnd }, weekIndex }) => {
    const { groups, selectedOccurrenceId, selectOccurrence, openOverlay } = useCalendar()
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `event-${event.occurrenceId}-${weekIndex}`,
        data: { type: 'move', event, weekIndex, startCol } satisfies EventDragData,
        attributes: { roleDescription: BAR_ROLE_DESCRIPTION },
    })
    const { occurrenceId, title, startDate, endDate, startTime, isAllDay } = event
    const color = getOccurrenceColor(event, groups)

    const handleMouseDown = ({ button }: MouseEvent) => {
        if (button === PRIMARY_BUTTON) selectOccurrence(event)
    }

    const handleDoubleClick = ({ clientX, clientY }: MouseEvent) =>
        openOverlay({ kind: 'detail', event, anchor: { x: clientX, y: clientY }, shouldTakeFocus: false })

    return (
        <EventMenu event={event}>
            <div
                data-slot='event-bar'
                className={cn('group pointer-events-auto absolute z-10 transition-opacity', isDragging && 'opacity-30')}
                style={{
                    top: lane * (EVENT_HEIGHT_PX + EVENT_GAP_PX),
                    left: `calc(${startCol} * ${COLUMN_WIDTH_PERCENT}% + 1px)`,
                    width: `calc(${span} * ${COLUMN_WIDTH_PERCENT}% - 2px)`,
                    height: EVENT_HEIGHT_PX,
                }}
                onMouseDown={handleMouseDown}
                onContextMenu={() => selectOccurrence(event)}
                onDoubleClick={handleDoubleClick}>
                <div
                    ref={setNodeRef}
                    {...attributes}
                    {...listeners}
                    aria-label={`${title}, ${startDate}${startDate === endDate ? '' : ` - ${endDate}`}`}
                    data-occurrence-id={occurrenceId}
                    className={cn(
                        'relative isolate flex size-full cursor-grab touch-manipulation items-center overflow-hidden bg-card px-1.5 text-xs font-medium text-foreground select-none focus-visible:-outline-offset-1 focus-visible:outline-ring',
                        isStart && 'rounded-s-[var(--sp-radius-control)] ps-2.5',
                        isEnd && 'rounded-e-[var(--sp-radius-control)]',
                        occurrenceId === selectedOccurrenceId && 'outline-1 -outline-offset-1 outline-signal',
                        isDragging && 'cursor-grabbing',
                    )}
                    onFocus={() => selectOccurrence(event)}>
                    <span aria-hidden='true' className={cn('pointer-events-none absolute inset-0 -z-10', EVENT_TINT_OPACITY_CLASS, color)} />
                    {isStart && <span aria-hidden='true' className={cn('pointer-events-none absolute inset-y-0 inset-s-0 -z-10 w-1', color)} />}
                    <span className='truncate'>
                        {isStart && !isAllDay && startTime && (
                            <span className='me-1 hidden text-muted-foreground min-[900px]:inline'>{startTime}</span>
                        )}
                        {title}
                    </span>
                </div>
                {isStart && <EventResizeHandle event={event} edge='start' lane={lane} />}
                {isEnd && <EventResizeHandle event={event} edge='end' lane={lane} />}
            </div>
        </EventMenu>
    )
}
