import { addDaysToDateOnly } from '@shared/lib/date-only'

const MONTH_LENGTH = 'YYYY-MM'.length
const MONDAY_SHIFT = 6
const DAYS_IN_WEEK = 7
const LAST_WEEKDAY_OFFSET = 6
const MAX_DAYS_IN_MONTH = 31

export const weekRange = (today: string) => {
    const daysFromMonday = (new Date(`${today}T00:00:00Z`).getUTCDay() + MONDAY_SHIFT) % DAYS_IN_WEEK
    const start = addDaysToDateOnly(today, -daysFromMonday)
    return { start, end: addDaysToDateOnly(start, LAST_WEEKDAY_OFFSET) }
}

export const monthRange = (today: string) => {
    const start = `${today.slice(0, MONTH_LENGTH)}-01`
    const nextMonth = addDaysToDateOnly(start, MAX_DAYS_IN_MONTH).slice(0, MONTH_LENGTH)
    return { start, end: addDaysToDateOnly(`${nextMonth}-01`, -1) }
}
