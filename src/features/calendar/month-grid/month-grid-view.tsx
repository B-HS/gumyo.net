'use client'

import type { FC } from 'react'
import { DndContext } from '@dnd-kit/core'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import type { CalendarEventPeriod, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { EventDragOverlay } from '@features/calendar/month-grid/event-drag-overlay'
import { DAYS_IN_WEEK } from '@features/calendar/month-grid/month-grid.constant'
import { useEventDrag } from '@features/calendar/month-grid/use-event-drag'
import { useGridKeyboard } from '@features/calendar/month-grid/use-grid-keyboard'
import { WeekRow } from '@features/calendar/month-grid/week-row'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { cn } from '@sharpening/core/lib/cn'

const { name, weekdays } = CALENDAR_MESSAGES.grid

export const MonthGridView: FC = () => {
    const { gridRef, weekRows, groups, selectOccurrence, changeEvent, focusGrid } = useCalendar()

    const savePeriod = (event: CalendarOccurrence, period: CalendarEventPeriod) => {
        focusGrid()
        void changeEvent(event, period)
    }

    const { contextProps, movedEvent, resizePreview } = useEventDrag({
        rows: weekRows,
        onStart: selectOccurrence,
        onMove: savePeriod,
        onResize: savePeriod,
    })
    const handleKeyDown = useGridKeyboard()

    return (
        <DndContext {...contextProps}>
            <ScrollFrame
                viewportRef={gridRef}
                role='grid'
                aria-label={name}
                tabIndex={0}
                onKeyDown={handleKeyDown}
                orientation='both'
                className='flex-1'
                viewportClassName='outline-none'
                contentClassName='flex flex-col'>
                <div role='row' className='sticky top-0 z-30 grid h-8 shrink-0 grid-cols-7 border-b border-border bg-card md:h-sub-bar'>
                    {weekdays.map((weekday, dayIndex) => (
                        <div
                            key={weekday}
                            role='columnheader'
                            className={cn(
                                'flex items-center justify-center border-e border-border text-2xs font-medium text-muted-foreground last:border-e-0',
                                dayIndex === 0 && 'text-destructive',
                                dayIndex === DAYS_IN_WEEK - 1 && 'text-info',
                            )}>
                            {weekday}
                        </div>
                    ))}
                </div>
                <div className='flex flex-1 flex-col'>
                    {weekRows.map((row, weekIndex) => (
                        <WeekRow key={row.dates[0]} row={row} weekIndex={weekIndex} resizePreview={resizePreview} />
                    ))}
                </div>
            </ScrollFrame>
            <EventDragOverlay event={movedEvent} color={getEventColor(movedEvent, groups)} />
        </DndContext>
    )
}
