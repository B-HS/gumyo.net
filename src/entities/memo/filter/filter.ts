import type { MemoPage } from '@entities/memo/page/page.schema'
import { hasTag } from '@entities/memo/tag/tag-name'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'

export type DateUnit = 'day' | 'week' | 'month'
/** A period that has today in it. */
export type DateSpan = { last: number; unit: DateUnit } | { this: DateUnit }
export type DateField = 'editedAt' | 'createdAt'

/** One condition, as the hub takes it. */
export type MemoCondition =
    | { field: 'tag'; operator: 'any_of' | 'all_of' | 'none_of'; value: readonly string[] }
    | { field: 'attachment'; operator: 'any_of'; value: readonly string[] }
    | { field: 'attachment'; operator: 'not_empty' }
    | { field: DateField; operator: 'within'; value: DateSpan }
    | { field: DateField; operator: 'is'; value: string }
    | { field: 'checklist'; operator: 'is'; value: 'any' | 'unchecked' | 'checked' }
    | { field: 'pinned' | 'favorite'; operator: 'is'; value: boolean }

export type MemoFilter = { match: 'all' | 'any'; conditions: readonly MemoCondition[] }

const DAYS_OF_WEEK = 7
const MONTH_START = '-01'
const YEAR_MONTH_LENGTH = 7

const startOfWeek = (today: string) => addDaysToDateOnly(today, -new Date(`${today}T00:00:00Z`).getUTCDay())

const subtractMonths = (today: string, count: number) => {
    const date = new Date(`${today}T00:00:00Z`)
    const day = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() - count + 1, 0)
    date.setUTCDate(Math.min(day, date.getUTCDate()))
    return date.toISOString().slice(0, today.length)
}

/** The first day of a period, which goes on until today. Weeks begin on Sunday, as they do on the hub unless the user has chosen otherwise. */
const getFirstDay = (span: DateSpan, today: string) => {
    if ('this' in span) return { day: today, week: startOfWeek(today), month: `${today.slice(0, YEAR_MONTH_LENGTH)}${MONTH_START}` }[span.this]
    if (span.unit === 'month') return addDaysToDateOnly(subtractMonths(today, span.last), 1)
    return addDaysToDateOnly(today, 1 - span.last * (span.unit === 'week' ? DAYS_OF_WEEK : 1))
}

/** Whether a page fits, or `null` when only the hub knows, because it depends on the text or the files. */
export const checkCondition = (page: MemoPage, condition: MemoCondition, today: string): boolean | null => {
    switch (condition.field) {
        case 'tag': {
            const { operator, value } = condition
            if (operator === 'all_of') return value.every((name) => hasTag(page.tags, name))
            return value.some((name) => hasTag(page.tags, name)) === (operator === 'any_of')
        }
        case 'editedAt':
        case 'createdAt': {
            const day = toDateOnly(new Date(condition.field === 'editedAt' ? page.updatedAt : page.createdAt))
            return condition.operator === 'is' ? day === condition.value : day >= getFirstDay(condition.value, today) && day <= today
        }
        case 'pinned':
            return page.isPinned === condition.value
        case 'favorite':
            return (page.favoritePosition !== null) === condition.value
        default:
            return null
    }
}
