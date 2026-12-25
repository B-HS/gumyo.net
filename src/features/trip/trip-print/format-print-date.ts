import { formatDateOnlyMonthDay } from '@shared/lib/date-only'
import { formatTripWeekdayRange } from '@shared/trip/lib/format-trip-date'

/** Formats a day as `10.01 (목)` for the narrow columns of the printed index and table. The cover shows the year. */
export const formatPrintDate = (date: string, locale: string) =>
    `${formatDateOnlyMonthDay(date)} (${formatTripWeekdayRange({ startDate: date, endDate: date }, locale)})`
