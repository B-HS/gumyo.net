import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { listProperties, type MemoSourceMap, type MemoViewMap } from '@entities/memo/database/database-parts'
import type { MemoSource, ViewType } from '@entities/memo/database/database.schema'
import { type DateSource, type DayBar, findDateSource } from '@entities/memo/database/row-bars'
import { readRowValue } from '@entities/memo/database/row-value'
import { isDoneRow } from '@entities/memo/database/task-list'
import type { MemoSchedule } from '@entities/memo/notification/notification.schema'
import { comparePositions } from '@entities/memo/page/page-position'
import { isListed, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDateOnly } from '@shared/lib/date-only'

/** Something on the calendar. `time` is when it begins, or `null` for whole days. */
export type CalendarItem = DayBar & { id: string; time: string | null } & (
        | { kind: 'event'; event: CalendarOccurrence }
        /** The date of a row. */
        | { kind: 'row'; page: MemoPage; source: MemoSource; dates: DateSource; isDone: boolean }
        | { kind: 'reminder'; page: MemoPage; schedule: MemoSchedule }
    )

export type EventItem = Extract<CalendarItem, { kind: 'event' }>

const DATED_VIEWS: readonly ViewType[] = ['calendar', 'timeline']

/** Which day and which minute a moment is where the clocks of `timeZone` are. A day without a time is the same everywhere. */
export const readMoment = (moment: string, timeZone: string): { day: string; time: string | null } => {
    if (isDateOnly(moment)) return { day: moment, time: null }
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date(moment))
    const { year, month, day, hour, minute } = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
    return { day: `${year}-${month}-${day}`, time: `${hour}:${minute}` }
}

/** The date that the rows of a source stand on: that of its first calendar or timeline, or the one that its tasks are due on. */
export const findCalendarDates = (source: MemoSource, views: MemoViewMap): DateSource | null => {
    const view = [...views.values()]
        .filter(({ sourceId, blockId, type }) => sourceId === source.id && blockId === null && DATED_VIEWS.includes(type))
        .toSorted((left, right) => comparePositions(left.position, right.position))[0]
    if (view !== undefined) return findDateSource(source, view)
    const dates = listProperties(source).filter(({ type }) => type === 'date')
    const start = dates.find(({ id }) => id === source.settings.tasks?.dateId) ?? dates[0]
    return start === undefined ? null : { start, end: null }
}

export const toEventItem = (event: CalendarOccurrence): EventItem => ({
    kind: 'event',
    id: event.occurrenceId,
    from: event.startDate,
    to: event.endDate < event.startDate ? event.startDate : event.endDate,
    time: event.isAllDay ? null : (event.startTime ?? null),
    event,
})

const readDate = (page: MemoPage, property: DateSource['start'] | null) => {
    const value = property === null ? null : readRowValue(page, property)
    return value !== null && 'date' in value ? value.date : null
}

/** The rows of all databases that have a date. */
export const listRowItems = (pages: MemoPageMap, sources: MemoSourceMap, views: MemoViewMap, timeZone: string): readonly CalendarItem[] => {
    const dated = new Map(
        [...sources.values()].flatMap((source) => {
            const dates = source.trashedAt === null ? findCalendarDates(source, views) : null
            return dates === null ? [] : [[source.id, { source, dates }] as const]
        }),
    )
    return [...pages.values()].flatMap((page): CalendarItem[] => {
        const found = page.sourceId === null || page.isTemplate || !isListed(page) ? undefined : dated.get(page.sourceId)
        const date = found === undefined ? null : readDate(page, found.dates.start)
        if (found === undefined || date === null) return []
        const { day: from, time } = readMoment(date.from, timeZone)
        const last = found.dates.end === null ? date.to : (readDate(page, found.dates.end)?.from ?? null)
        const to = last === null ? from : readMoment(last, timeZone).day
        return [{ kind: 'row', id: `row:${page.id}`, from, to: to < from ? from : to, time, page, ...found, isDone: isDoneRow(page, found.source) }]
    })
}

/** What is still to ring. The reminder of a date that is on the calendar itself is left out. */
export const listReminderItems = (
    schedules: readonly MemoSchedule[],
    pages: MemoPageMap,
    rows: readonly CalendarItem[],
    timeZone: string,
): readonly CalendarItem[] => {
    const shown = new Set(rows.flatMap((item) => (item.kind === 'row' ? [`${item.page.id}:${item.dates.start.id}`] : [])))
    return schedules.flatMap((schedule): CalendarItem[] => {
        const { id, kind, pageId, propertyId, nextAt } = schedule
        const page = pages.get(pageId)
        if (kind !== 'reminder' || nextAt === null || page === undefined || shown.has(`${pageId}:${propertyId}`)) return []
        const { day, time } = readMoment(nextAt, timeZone)
        return [{ kind: 'reminder', id: `reminder:${id}`, from: day, to: day, time, page, schedule }]
    })
}

const compareTimes = (left: string | null, right: string | null) => {
    if (left === right) return 0
    if (left === null) return -1
    return right === null || left > right ? 1 : -1
}

/** Whole days first, then by the clock. */
export const sortItems = (items: readonly CalendarItem[]) => items.toSorted((left, right) => compareTimes(left.time, right.time))

export const isOnDay = ({ from, to }: DayBar, day: string) => from <= day && to >= day

/** Every day that has something on it, the first one also without. */
export const listAgendaDays = (items: readonly CalendarItem[], days: readonly string[]) =>
    days.flatMap((day, index) => {
        const found = sortItems(items.filter((item) => isOnDay(item, day)).map((item) => (item.from === day ? item : { ...item, time: null })))
        return index === 0 || found.length > 0 ? [{ day, items: found }] : []
    })
