import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { formatDateOnly, formatDateOnlyRange } from '@shared/lib/date-only'

type Period = { from?: string; to?: string }

const createPeriodText = ({ from, to }: Period) => {
    if (from && to) return formatDateOnlyRange({ startDate: from, endDate: to })
    if (from) return `${formatDateOnly(from)}부터`
    return to ? `${formatDateOnly(to)}까지` : null
}

/** Condition for the days in the address. Empty without any. */
export const createPeriodConditions = (period: Period): readonly ListCondition[] => {
    const value = createPeriodText(period)
    return value === null ? [] : [{ name: '기간', value, params: ['from', 'to'] }]
}
