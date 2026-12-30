import { z } from 'zod'
import type { MemoGroupWay } from '@entities/memo/database/database.schema'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import type { WeekStart } from '@entities/memo/settings/settings.schema'
import { addDaysToDateOnly, fromDateOnly, isDateOnly, toDateOnly } from '@shared/lib/date-only'

export const PERIOD_UNITS = ['day', 'week', 'month', 'year'] as const

const unitSchema = z.enum(PERIOD_UNITS)
const countSchema = z.number().int().positive()

/** A period with today in it. */
export const rowSpanSchema = z.union([
    z.object({ last: countSchema, unit: unitSchema }),
    z.object({ next: countSchema, unit: unitSchema }),
    z.object({ this: unitSchema }),
])

export type RowSpan = z.output<typeof rowSpanSchema>
type PeriodUnit = (typeof PERIOD_UNITS)[number]

/** From one time up to another one, which is not a part of it. */
export type RowPeriod = { from: number; to: number }

const DAYS_OF_WEEK = 7
const MONTHS_OF_YEAR = 12
const YEAR_MONTH_LENGTH = 7
const YEAR_LENGTH = 4
const DATE_LENGTH = 10
const WEEKDAY = { sunday: 0, monday: 1 } as const satisfies Record<WeekStart, number>

const toUtc = (day: string) => new Date(`${day}T00:00:00Z`)

/** The same day some months away, or the last one of that month. */
export const addMonthsToDateOnly = (day: string, count: number) => {
    const date = toUtc(day)
    const wanted = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + count + 1, 0)
    date.setUTCDate(Math.min(wanted, date.getUTCDate()))
    return date.toISOString().slice(0, DATE_LENGTH)
}

const addUnits = (day: string, unit: PeriodUnit, count: number) => {
    if (unit === 'day' || unit === 'week') return addDaysToDateOnly(day, unit === 'day' ? count : count * DAYS_OF_WEEK)
    return addMonthsToDateOnly(day, unit === 'month' ? count : count * MONTHS_OF_YEAR)
}

/** The first days of all periods from one up to another one, or `null` when there are more than that. */
export const listPeriods = (first: string, last: string, unit: PeriodUnit, limit: number): readonly string[] | null => {
    const days = Array.from({ length: limit + 1 }, (_, index) => addUnits(first, unit, index)).filter((day) => day <= last)
    return days.length > limit ? null : days
}

/** The first day of the week, month or year that a day is in. */
export const findFirstDay = (day: string, way: MemoGroupWay | PeriodUnit, weekStartsOn: WeekStart) => {
    if (way === 'week') return addDaysToDateOnly(day, -((toUtc(day).getUTCDay() - WEEKDAY[weekStartsOn] + DAYS_OF_WEEK) % DAYS_OF_WEEK))
    if (way === 'month') return `${day.slice(0, YEAR_MONTH_LENGTH)}-01`
    return way === 'year' ? `${day.slice(0, YEAR_LENGTH)}-01-01` : day
}

/** The first day of a period and the one after its last. */
export const findSpanDays = (span: RowSpan, { today, weekStartsOn }: MemoCalendar): readonly [string, string] => {
    if ('this' in span) {
        const first = findFirstDay(today, span.this, weekStartsOn)
        return [first, addUnits(first, span.this, 1)]
    }
    const tomorrow = addDaysToDateOnly(today, 1)
    return 'last' in span ? [addUnits(tomorrow, span.unit, -span.last), tomorrow] : [today, addUnits(today, span.unit, span.next)]
}

/** The day of a moment, in the time zone of the browser when it has a time. */
export const toDay = (moment: string) => (isDateOnly(moment) ? moment : toDateOnly(new Date(moment)))

/**
 * Turns days into numbers to compare. Days without a time are the same everywhere, so they are only compared with each other,
 * and moments with a time are compared with midnight in the time zone of the browser.
 */
export const readDayStart = (day: string, hasTime: boolean) => (hasTime ? (fromDateOnly(day)?.getTime() ?? Number.NaN) : toUtc(day).getTime())

export const readMoment = (moment: string) => (isDateOnly(moment) ? toUtc(moment).getTime() : Date.parse(moment))

/** The time that a moment stands for, which is a whole day when it has no time of its own. */
export const readMomentPeriod = (moment: string, hasTime: boolean): RowPeriod => {
    if (hasTime && !isDateOnly(moment)) return { from: Date.parse(moment), to: Date.parse(moment) + 1 }
    const day = toDay(moment)
    return { from: readDayStart(day, hasTime), to: readDayStart(addDaysToDateOnly(day, 1), hasTime) }
}
