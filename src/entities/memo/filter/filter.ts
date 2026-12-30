import { findSpanDays } from '@entities/memo/database/row-period'
import { type MemoCondition, type MemoFilter, readCondition, readGroup } from '@entities/memo/filter/filter.schema'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { hasTag } from '@entities/memo/tag/tag-name'
import { toDateOnly } from '@shared/lib/date-only'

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
            if (condition.operator === 'is') return day === condition.value
            const [first, end] = findSpanDays(condition.value, calendar)
            return day >= first && day < end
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
