import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoScale, MemoSource, MemoView, PropertyType } from '@entities/memo/database/database.schema'
import { addMonthsToDateOnly, findFirstDay, toDay } from '@entities/memo/database/row-period'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoDateValue, MemoValue, MemoValueChanges } from '@entities/memo/database/value.schema'
import type { WeekStart } from '@entities/memo/settings/settings.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { addDaysToDateOnly, countDaysBetweenDateOnly, isDateOnly } from '@shared/lib/date-only'

/** Where calendars and timelines read the days of a row. `end` is a property of its own for the last day. */
export type DateSource = { start: MemoProperty; end: MemoProperty | null }

/** Days from one to another, both included. */
export type DayBar = { from: string; to: string }

/** The days of a row. */
export type RowBar = DayBar & { page: MemoPage }

/** A bar in a part of the calendar. `start` counts days from the first one that is shown. */
export type PlacedBar<Bar extends DayBar = RowBar> = Bar & { start: number; span: number; isStart: boolean; isEnd: boolean; lane: number }

/** What a drag does: it moves the whole bar, or one of its ends. */
export type BarChange = { kind: 'move' | 'start' | 'end'; days: number }

const DATE_TYPES: readonly PropertyType[] = ['date', 'created_time', 'edited_time']

export const listDateProperties = (properties: readonly MemoProperty[]) => properties.filter(({ type }) => DATE_TYPES.includes(type))

/** The dates that a view goes by. Without a choice it is the first date that the user writes. */
export const findDateSource = (source: MemoSource, { config }: MemoView): DateSource | null => {
    const dates = listDateProperties(listProperties(source))
    const start = dates.find(({ id }) => id === config.datePropertyId) ?? dates.find(({ type }) => type === 'date')
    if (start === undefined) return null
    return { start, end: dates.find(({ id }) => id === config.endPropertyId && id !== start.id) ?? null }
}

/** Whether the user can move bars, which writes the dates. */
export const canMoveBars = ({ start, end }: DateSource) => start.type === 'date' && (end === null || end.type === 'date')

const readDate = (value: MemoValue | null): MemoDateValue | null => (value !== null && 'date' in value ? value.date : null)

export const readRowBar = (page: MemoPage, { start, end }: DateSource): RowBar | null => {
    const date = readDate(readRowValue(page, start))
    if (date === null) return null
    const from = toDay(date.from)
    const last = end === null ? date.to : (readDate(readRowValue(page, end))?.from ?? null)
    const to = last === null ? from : toDay(last)
    return { page, from, to: to < from ? from : to }
}

/** Keeps an end from going past the other one. */
export const changeBar = <Bar extends DayBar>(bar: Bar, { kind, days }: BarChange): Bar => {
    const from = kind === 'end' ? bar.from : addDaysToDateOnly(bar.from, days)
    const to = kind === 'start' ? bar.to : addDaysToDateOnly(bar.to, days)
    if (from <= to) return { ...bar, from, to }
    return kind === 'start' ? { ...bar, from: bar.to } : { ...bar, to: bar.from }
}

/** The same time of the day some days away. */
const shiftMoment = (moment: string, days: number) => {
    if (isDateOnly(moment)) return addDaysToDateOnly(moment, days)
    const date = new Date(moment)
    date.setDate(date.getDate() + days)
    return date.toISOString()
}

/** What a row has to have after a drag. */
export const createBarValues = (page: MemoPage, { start, end }: DateSource, change: BarChange): MemoValueChanges => {
    const date = readDate(readRowValue(page, start))
    const bar = readRowBar(page, { start, end })
    if (date === null || bar === null) return {}
    const next = changeBar(bar, change)
    const from = shiftMoment(date.from, countDaysBetweenDateOnly(bar.from, next.from))
    const toDays = countDaysBetweenDateOnly(bar.to, next.to)
    if (end === null) {
        const to = next.from === next.to && (date.to === null || change.kind !== 'move') ? null : shiftMoment(date.to ?? date.from, toDays)
        return { [start.id]: { date: { ...date, from, to } } }
    }
    const last = readDate(readRowValue(page, end))
    const changed: MemoValueChanges = next.from === bar.from ? {} : { [start.id]: { date: { ...date, from } } }
    if (toDays === 0) return changed
    return {
        ...changed,
        [end.id]: { date: { from: shiftMoment(last?.from ?? date.from, toDays), to: null, timeZone: last?.timeZone ?? date.timeZone } },
    }
}

const compareBars = (left: DayBar, right: DayBar) => {
    if (left.from !== right.from) return left.from < right.from ? -1 : 1
    return countDaysBetweenDateOnly(left.to, right.to)
}

/** Puts bars side by side into the days from `firstDay` on. Bars on the same day get different lanes, the longest one the first. */
export const placeBars = <Bar extends DayBar>(bars: readonly Bar[], firstDay: string, length: number): readonly PlacedBar<Bar>[] =>
    bars.toSorted(compareBars).reduce<readonly PlacedBar<Bar>[]>((placed, bar) => {
        const [first, last] = [countDaysBetweenDateOnly(firstDay, bar.from), countDaysBetweenDateOnly(firstDay, bar.to)]
        if (last < 0 || first >= length) return placed
        const start = Math.max(0, first)
        const span = Math.min(last, length - 1) - start + 1
        const taken = new Set(placed.filter((other) => start < other.start + other.span && other.start < start + span).map(({ lane }) => lane))
        const lane = Array.from({ length: placed.length + 1 }, (_, index) => index).find((index) => !taken.has(index)) ?? placed.length
        return [...placed, { ...bar, start, span, isStart: first >= 0, isEnd: last < length, lane }]
    }, [])

const DAYS_OF_WEEK = 7

/** The weeks that a month touches, as their first days. */
export const listMonthWeeks = (month: string, weekStartsOn: WeekStart): readonly string[] => {
    const first = findFirstDay(findFirstDay(month, 'month', weekStartsOn), 'week', weekStartsOn)
    const next = addMonthsToDateOnly(findFirstDay(month, 'month', weekStartsOn), 1)
    return Array.from({ length: Math.ceil(countDaysBetweenDateOnly(first, next) / DAYS_OF_WEEK) }, (_, week) =>
        addDaysToDateOnly(first, week * DAYS_OF_WEEK),
    )
}

/** How a timeline draws a scale: how wide a day is, how many months are there at once, and what its lines stand for. */
export const TIMELINE_SCALES = {
    day: { dayWidth: 44, months: 2, line: 'day' },
    week: { dayWidth: 20, months: 4, line: 'week' },
    month: { dayWidth: 8, months: 12, line: 'month' },
    quarter: { dayWidth: 4, months: 24, line: 'month' },
    year: { dayWidth: 1.5, months: 60, line: 'year' },
} as const satisfies Partial<Record<MemoScale, { dayWidth: number; months: number; line: PeriodLine }>>

export type TimelineScale = keyof typeof TIMELINE_SCALES
export const TIMELINE_SCALE_NAMES = ['day', 'week', 'month', 'quarter', 'year'] as const satisfies readonly TimelineScale[]

/** Hours and two weeks look like the scale next to them. */
export const getTimelineScale = (scale: MemoScale | undefined): TimelineScale => {
    if (scale === 'hours') return 'day'
    if (scale === 'two_weeks') return 'week'
    return scale ?? 'week'
}

const MONTHS_OF_YEAR = 12
/** The fewest days that a period can have, so that the count is never too small. */
const SHORTEST = { day: 1, week: DAYS_OF_WEEK, month: 28, year: 365 } as const

export type PeriodLine = keyof typeof SHORTEST

/** The first days of the periods in a range, the one that the range begins with included. */
export const listPeriodStarts = (firstDay: string, length: number, line: PeriodLine, weekStartsOn: WeekStart): readonly string[] => {
    const first = findFirstDay(firstDay, line, weekStartsOn)
    const end = addDaysToDateOnly(firstDay, length)
    const findStart = (index: number) => {
        if (line === 'day' || line === 'week') return addDaysToDateOnly(first, index * SHORTEST[line])
        return addMonthsToDateOnly(first, line === 'month' ? index : index * MONTHS_OF_YEAR)
    }
    return Array.from({ length: Math.ceil(length / SHORTEST[line]) + 1 }, (_, index) => findStart(index)).filter((day) => day < end)
}
