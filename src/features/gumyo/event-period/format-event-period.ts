import type { CalendarEventPeriod } from '@entities/hub-calendar/hub-calendar.type'
import { formatDateOnly, formatDateOnlyMonthDay, formatDateOnlyRange } from '@shared/lib/date-only'

const YEAR_LENGTH = 4

const joinTime = (date: string, time: string | undefined) => (time ? `${date} ${time}` : date)

/**
 * Writes the dates and times of an event as they are on the clock of its owner, such as `2026.12.25 09:00 – 10:00`.
 * An all-day event has only dates, a single day is written once, and the end keeps its year when the year changes.
 * @param period - `endDate` is the last day, as the calendar entities give it
 */
export const formatEventPeriod = ({ startDate, endDate, startTime, endTime, isAllDay }: CalendarEventPeriod) => {
    if (isAllDay || (!startTime && !endTime)) return formatDateOnlyRange({ startDate, endDate })

    const start = joinTime(formatDateOnly(startDate), startTime)
    if (startDate === endDate) return endTime && endTime !== startTime ? `${start} – ${endTime}` : start

    const isSameYear = startDate.slice(0, YEAR_LENGTH) === endDate.slice(0, YEAR_LENGTH)
    return `${start} – ${joinTime(isSameYear ? formatDateOnlyMonthDay(endDate) : formatDateOnly(endDate), endTime)}`
}
