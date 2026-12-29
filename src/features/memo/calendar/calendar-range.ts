import type { DayBar } from '@entities/memo/database/row-bars'
import { listMonthWeeks } from '@entities/memo/database/row-bars'
import type { WeekStart } from '@entities/memo/settings/settings.schema'
import { addDaysToDateOnly } from '@shared/lib/date-only'

const DAYS_OF_WEEK = 7
/** How many days the list below a day looks ahead. */
export const AGENDA_DAYS = 14

/** The weeks around the month of a day, and what the list of its last day needs. All parts of the screen read the same days, so there is one request. */
export const getCalendarRange = (day: string, weekStartsOn: WeekStart): DayBar => {
    const weeks = listMonthWeeks(day, weekStartsOn)
    return { from: weeks[0] ?? day, to: addDaysToDateOnly(weeks.at(-1) ?? day, DAYS_OF_WEEK + AGENDA_DAYS - 1) }
}
