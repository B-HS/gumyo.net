'use client'

import type { FC } from 'react'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { EventBar } from '@features/calendar/month-grid/event-bar'
import { MonthCell } from '@features/calendar/month-grid/month-cell'
import type { WeekRow as WeekRowData } from '@features/calendar/month-grid/month-grid.type'
import { MoreEventsButton } from '@features/calendar/month-grid/more-events-button'
import { getOccurrenceColor } from '@features/calendar/month-grid/occurrence-color'
import { ResizePreview } from '@features/calendar/month-grid/resize-preview'
import type { EventResizePreview } from '@features/calendar/month-grid/use-event-drag'

type WeekRowProps = { row: WeekRowData; weekIndex: number; resizePreview: EventResizePreview | null }

export const WeekRow: FC<WeekRowProps> = ({ row: { dates, layouts, overflowByDay, minHeight }, weekIndex, resizePreview }) => {
    const { groups } = useCalendar()

    return (
        <div role='row' data-week-row className='relative grid flex-1 grid-cols-7' style={{ minHeight }}>
            {dates.map((date, dayIndex) => (
                <MonthCell key={date} date={date} dayIndex={dayIndex} weekIndex={weekIndex} />
            ))}
            <div className='pointer-events-none absolute inset-x-0 top-7 bottom-0 overflow-hidden'>
                {layouts.map((layout) => (
                    <EventBar key={layout.event.occurrenceId} layout={layout} weekIndex={weekIndex} />
                ))}
                {dates.map((date, dayIndex) => {
                    const count = overflowByDay[dayIndex].length
                    return count > 0 && <MoreEventsButton key={date} date={date} dayIndex={dayIndex} count={count} />
                })}
                {resizePreview && <ResizePreview preview={resizePreview} weekDates={dates} color={getOccurrenceColor(resizePreview.event, groups)} />}
            </div>
        </div>
    )
}
