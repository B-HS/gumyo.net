export const DATE_ONLY_FORMAT = 'YYYY-MM-DD'

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const DATE_ONLY_LENGTH = DATE_ONLY_FORMAT.length
const YEAR_LENGTH = 4
const DATE_PART_LENGTH = 2
export const MS_PER_DAY = 24 * 60 * 60 * 1000

const toUtcDate = (value: string) => new Date(`${value}T00:00:00Z`)

export const isDateOnly = (value: string) => {
    if (!DATE_ONLY_PATTERN.test(value)) return false

    const date = toUtcDate(value)
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** Reads the calendar day of a `Date` in the runtime's local time zone. */
export const toDateOnly = (date: Date) =>
    [
        String(date.getFullYear()).padStart(YEAR_LENGTH, '0'),
        String(date.getMonth() + 1).padStart(DATE_PART_LENGTH, '0'),
        String(date.getDate()).padStart(DATE_PART_LENGTH, '0'),
    ].join('-')

/** Returns local midnight of the day, or `undefined` when the value is empty, malformed or not a real day. */
export const fromDateOnly = (value: string | null | undefined) => (value && isDateOnly(value) ? new Date(`${value}T00:00:00`) : undefined)

export const addDaysToDateOnly = (value: string, days: number) =>
    new Date(toUtcDate(value).getTime() + days * MS_PER_DAY).toISOString().slice(0, DATE_ONLY_LENGTH)

/** Returns the first day of the month of a day, or of the month that lies `monthOffset` months from it. */
export const getMonthStart = (value: string, monthOffset = 0) => {
    const date = toUtcDate(value)
    date.setUTCMonth(date.getUTCMonth() + monthOffset, 1)
    return date.toISOString().slice(0, DATE_ONLY_LENGTH)
}

/** Counts the days from one day to another. The result is negative when `to` is the earlier one. */
export const countDaysBetweenDateOnly = (from: string, to: string) => (toUtcDate(to).getTime() - toUtcDate(from).getTime()) / MS_PER_DAY

export const getTodayDateOnly = (timeZone: string) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts()
    const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]))

    return `${year}-${month}-${day}`
}

export const formatDateOnly = (value: string) => value.replaceAll('-', '.')

export const formatDateOnlyMonthDay = (value: string) => formatDateOnly(value.slice(YEAR_LENGTH + 1))

/** Formats a period as `2026.12.25 – 12.27`. The end keeps its year when the year changes, and a single day is written once. */
export const formatDateOnlyRange = ({ startDate, endDate }: { startDate: string; endDate: string }) => {
    if (startDate === endDate) return formatDateOnly(startDate)

    const isSameYear = startDate.slice(0, YEAR_LENGTH) === endDate.slice(0, YEAR_LENGTH)
    return `${formatDateOnly(startDate)} – ${isSameYear ? formatDateOnlyMonthDay(endDate) : formatDateOnly(endDate)}`
}
