import type { CalendarEventPeriod, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { ResizeEdge } from '@features/calendar/month-grid/month-grid.type'
import { addDaysToDateOnly } from '@shared/lib/date-only'

const getPeriod = ({ startDate, endDate, startTime, endTime, isAllDay }: CalendarOccurrence): CalendarEventPeriod => ({
    startDate,
    endDate,
    startTime,
    endTime,
    isAllDay,
})

const getMinimumDayOffset = ({ isAllDay, startTime, endTime }: CalendarOccurrence) =>
    !isAllDay && startTime && endTime && endTime <= startTime ? 1 : 0

/** Returns the period after a move by whole days. The preview and the saved change both use it. */
export const moveEvent = ({ event, dayDelta }: { event: CalendarOccurrence; dayDelta: number }): CalendarEventPeriod => ({
    ...getPeriod(event),
    startDate: addDaysToDateOnly(event.startDate, dayDelta),
    endDate: addDaysToDateOnly(event.endDate, dayDelta),
})

/**
 * Returns the period after one edge is dragged to a day. The preview and the saved change both use it.
 * The edge stops at the other one, so at least one day is left. An event that ends at an earlier time than it starts keeps its night.
 */
export const resizeEvent = ({ event, edge, date }: { event: CalendarOccurrence; edge: ResizeEdge; date: string }): CalendarEventPeriod => {
    const minimumDayOffset = getMinimumDayOffset(event)
    if (edge === 'start') {
        const latestStart = addDaysToDateOnly(event.endDate, -minimumDayOffset)
        return { ...getPeriod(event), startDate: date < latestStart ? date : latestStart }
    }

    const earliestEnd = addDaysToDateOnly(event.startDate, minimumDayOffset)
    return { ...getPeriod(event), endDate: date > earliestEnd ? date : earliestEnd }
}
