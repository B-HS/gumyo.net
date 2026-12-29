import type { CalendarUse } from '@entities/memo/connection/connection.schema'
import type { CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'

/** The events of some days, as the hub had them. */
export type StoredEvents = { startDate: string; endDate: string; events: readonly CalendarOccurrence[] }

/** What this device keeps of the calendar, so that it can be read without a connection. The ranges are the last ones that were shown, the newest first. */
export type StoredCalendar = { use: CalendarUse | null; groups: readonly CalendarGroup[]; ranges: readonly StoredEvents[] }

export const EMPTY_CALENDAR: StoredCalendar = { use: null, groups: [], ranges: [] }

const KEPT_RANGES = 12

/** Puts a range at the front and forgets the oldest ones. */
export const keepEvents = (calendar: StoredCalendar, added: StoredEvents): StoredCalendar => ({
    ...calendar,
    ranges: [added, ...calendar.ranges.filter(({ startDate, endDate }) => startDate !== added.startDate || endDate !== added.endDate)].slice(
        0,
        KEPT_RANGES,
    ),
})

/** What is known of some days, or `null` when nothing of them was ever shown. The newest range tells of an event that is in several. */
export const findKeptEvents = ({ ranges }: StoredCalendar, startDate: string, endDate: string): readonly CalendarOccurrence[] | null => {
    const known = ranges.filter((range) => range.startDate <= endDate && range.endDate >= startDate)
    if (known.length === 0) return null
    const events = known.toReversed().flatMap((range) => range.events)
    return [...new Map(events.map((event) => [event.occurrenceId, event])).values()].filter(
        (event) => event.startDate <= endDate && event.endDate >= startDate,
    )
}
