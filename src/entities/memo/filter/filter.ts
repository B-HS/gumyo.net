import { type DateSpan, type MemoCondition, type MemoFilter, readCondition, readGroup } from '@entities/memo/filter/filter.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { WeekStart } from '@entities/memo/settings/settings.schema'
import { hasTag } from '@entities/memo/tag/tag-name'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'

/** What the periods of a condition count from. `today` is the day in the time zone of the browser. */
export type MemoCalendar = { today: string; weekStartsOn: WeekStart }

const DAYS_OF_WEEK = 7
const MONTH_START = '-01'
const YEAR_MONTH_LENGTH = 7

const WEEKDAY = { sunday: 0, monday: 1 } as const satisfies Record<WeekStart, number>

const startOfWeek = ({ today, weekStartsOn }: MemoCalendar) => {
    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()
    return addDaysToDateOnly(today, -((weekday - WEEKDAY[weekStartsOn] + DAYS_OF_WEEK) % DAYS_OF_WEEK))
}

const subtractMonths = (today: string, count: number) => {
    const date = new Date(`${today}T00:00:00Z`)
    const day = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() - count + 1, 0)
    date.setUTCDate(Math.min(day, date.getUTCDate()))
    return date.toISOString().slice(0, today.length)
}

/** The first day of a period, which goes on until today. */
const getFirstDay = (span: DateSpan, calendar: MemoCalendar) => {
    const { today } = calendar
    if ('this' in span) return { day: today, week: startOfWeek(calendar), month: `${today.slice(0, YEAR_MONTH_LENGTH)}${MONTH_START}` }[span.this]
    if (span.unit === 'month') return addDaysToDateOnly(subtractMonths(today, span.last), 1)
    return addDaysToDateOnly(today, 1 - span.last * (span.unit === 'week' ? DAYS_OF_WEEK : 1))
}

/** Whether a page fits, or `null` when only the hub knows, because it depends on the text or the files. */
export const checkCondition = (page: MemoPage, condition: MemoCondition, calendar: MemoCalendar): boolean | null => {
    switch (condition.field) {
        case 'tag': {
            const { operator, value } = condition
            if (operator === 'all_of') return value.every((name) => hasTag(page.tags, name))
            return value.some((name) => hasTag(page.tags, name)) === (operator === 'any_of')
        }
        case 'editedAt':
        case 'createdAt': {
            const day = toDateOnly(new Date(condition.field === 'editedAt' ? page.updatedAt : page.createdAt))
            return condition.operator === 'is' ? day === condition.value : day >= getFirstDay(condition.value, calendar) && day <= calendar.today
        }
        case 'pinned':
            return page.isPinned === condition.value
        case 'favorite':
            return (page.favoritePosition !== null) === condition.value
        default:
            return null
    }
}

type PageTest = (page: MemoPage) => boolean | null

const createRuleTest = (rule: unknown, calendar: MemoCalendar): PageTest => {
    const condition = readCondition(rule)
    if (condition !== null) return (page) => checkCondition(page, condition, calendar)

    const group = readGroup(rule)
    return group === null ? () => null : createFilterTest(group, calendar)
}

/** Tells for each page whether it fits, or `null` when only the hub knows. */
export const createFilterTest = ({ match, conditions }: MemoFilter, calendar: MemoCalendar): PageTest => {
    const tests = conditions.map((condition) => createRuleTest(condition, calendar))
    const decisive = match === 'any'

    return (page) => {
        const results = tests.map((test) => test(page))
        if (results.includes(decisive)) return decisive
        if (results.includes(null)) return null
        return results.length === 0 || !decisive
    }
}
