import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { formatDateOnlyRange } from '@shared/lib/date-only'

type EventPeriod = Pick<CalendarOccurrence, 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'isAllDay'>

/** Writes the days and the time of day of an occurrence. `time` is empty when the event has no time. */
export const formatEventPeriod = ({ startDate, endDate, startTime, endTime, isAllDay }: EventPeriod) => ({
    dates: formatDateOnlyRange({ startDate, endDate }),
    time: isAllDay ? CALENDAR_MESSAGES.event.fields.allDay : [startTime, endTime].filter(Boolean).join(' – '),
})
