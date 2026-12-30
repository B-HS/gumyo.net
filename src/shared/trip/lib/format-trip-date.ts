import { formatDateOnly, formatDateOnlyRange } from '@shared/lib/date-only'
import { formatOrdinal } from '@shared/lib/format-ordinal'

const DEFAULT_LOCALE = 'ko'
const WEEKDAY_SEPARATOR = '–'

type TripDateRangeSource = { startDate: string; endDate: string }

const formatWeekday = (date: string, locale: string) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))

/** Formats the weekdays of a period as `목–수`. A single day has one weekday. */
export const formatTripWeekdayRange = ({ startDate, endDate }: TripDateRangeSource, locale = DEFAULT_LOCALE) => {
    const startWeekday = formatWeekday(startDate, locale)
    return startDate === endDate ? startWeekday : `${startWeekday}${WEEKDAY_SEPARATOR}${formatWeekday(endDate, locale)}`
}

/** Formats a period as `2026.10.01 – 10.07 (목–수)`. */
export const formatTripDateRange = (range: TripDateRangeSource, locale = DEFAULT_LOCALE) =>
    `${formatDateOnlyRange(range)} (${formatTripWeekdayRange(range, locale)})`

/** Formats a day as `2026.10.01 (목)`. */
export const formatDateWithWeekday = (date: string, locale = DEFAULT_LOCALE) => `${formatDateOnly(date)} (${formatWeekday(date, locale)})`

export const formatDayNumber = (dayIndex: number) => formatOrdinal(dayIndex + 1)
