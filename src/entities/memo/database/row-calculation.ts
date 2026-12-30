import {
    type CalculationFunction,
    type MemoProperty,
    type PropertyType,
    STATUS_GROUPS,
    type StatusGroup,
} from '@entities/memo/database/database.schema'
import { readMoment, toDay } from '@entities/memo/database/row-period'
import { findOptions, readRowValue } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { countDaysBetweenDateOnly } from '@shared/lib/date-only'

/** What a calculation comes to. `null` is for nothing to calculate with. */
export type Calculated =
    | { type: 'count' | 'share' | 'number' | 'days'; value: number }
    | { type: 'date'; value: string }
    | { type: 'groups'; isShare: boolean; value: readonly { group: StatusGroup; value: number }[] }
    | null

const COUNTS = ['count', 'count_values', 'count_unique', 'count_empty', 'count_not_empty', 'percent_empty', 'percent_not_empty'] as const
const NUMBERS = ['sum', 'average', 'median', 'min', 'max', 'range'] as const
const DATES = ['earliest', 'latest', 'date_range'] as const
const FLAGS = ['checked', 'unchecked', 'percent_checked'] as const
const GROUPS = ['count_per_group', 'percent_per_group'] as const
const DATE_TYPES: readonly PropertyType[] = ['date', 'created_time', 'edited_time']

/** The calculations that say something about a property. */
export const listCalculations = ({ type }: MemoProperty): readonly CalculationFunction[] => {
    if (type === 'number') return [...COUNTS, ...NUMBERS]
    if (type === 'checkbox') return ['count', ...FLAGS]
    if (type === 'status') return [...COUNTS, ...GROUPS]
    return DATE_TYPES.includes(type) ? [...COUNTS, ...DATES] : COUNTS
}

/** What a value is made of. An option or a person counts by itself. */
const listParts = (value: MemoValue): readonly string[] => {
    if ('verification' in value) return [`${value.verification.until}`]
    const [inside] = Object.values(value)
    return Array.isArray(inside) ? inside.map((part) => JSON.stringify(part)) : [JSON.stringify(inside)]
}

const calculateNumbers = (name: (typeof NUMBERS)[number], numbers: readonly number[]): Calculated => {
    const [first, last] = [numbers[0], numbers.at(-1)]
    if (first === undefined || last === undefined) return null
    const sum = numbers.reduce((total, number) => total + number, 0)
    const middle = Math.floor(numbers.length / 2)
    const [below = first, above = first] = [numbers[middle - 1], numbers[middle]]
    const results = {
        sum,
        average: sum / numbers.length,
        median: numbers.length % 2 === 0 ? (below + above) / 2 : above,
        min: first,
        max: last,
        range: last - first,
    }
    return { type: 'number', value: results[name] }
}

const calculateDates = (name: (typeof DATES)[number], values: readonly MemoValue[]): Calculated => {
    const dates = values.flatMap((value) => ('date' in value ? [value.date] : []))
    const byTime = (left: string, right: string) => readMoment(left) - readMoment(right)
    const first = dates.map(({ from }) => from).toSorted(byTime)[0]
    const last = dates
        .map(({ from, to }) => to ?? from)
        .toSorted(byTime)
        .at(-1)
    if (first === undefined || last === undefined) return null
    if (name === 'date_range') return { type: 'days', value: countDaysBetweenDateOnly(toDay(first), toDay(last)) }
    return { type: 'date', value: name === 'earliest' ? first : last }
}

const isIn = <Name extends string>(names: readonly Name[], name: string): name is Name => names.some((other) => other === name)

/** What the number of a calculation stands for, or `null` when it does not come to one single number. */
export const getNumberType = (name: CalculationFunction) => {
    if (isIn(NUMBERS, name)) return 'number'
    if (name === 'date_range') return 'days'
    if (isIn(DATES, name) || isIn(GROUPS, name)) return null
    return name.startsWith('percent') ? 'share' : 'count'
}

/** Works out one number for the rows of a view or of a group. */
export const calculateRows = (rows: readonly MemoPage[], property: MemoProperty, name: CalculationFunction): Calculated => {
    const values = rows.flatMap((page) => readRowValue(page, property) ?? [])
    const share = (part: number): Calculated => (rows.length === 0 ? null : { type: 'share', value: part / rows.length })
    const checked = values.filter((value) => 'checkbox' in value && value.checkbox).length

    if (isIn(NUMBERS, name)) {
        const numbers = values.flatMap((value) => ('number' in value ? [value.number] : [])).toSorted((left, right) => left - right)
        return calculateNumbers(name, numbers)
    }
    if (isIn(DATES, name)) return calculateDates(name, values)
    if (isIn(GROUPS, name)) {
        const isShare = name === 'percent_per_group'
        const counts = Map.groupBy(
            values.flatMap((value) => findOptions(property, value)),
            ({ group }) => group,
        )
        const parts = STATUS_GROUPS.map((group) => ({ group, count: counts.get(group)?.length ?? 0 })).filter(({ count }) => count > 0)
        return parts.length === 0
            ? null
            : { type: 'groups', isShare, value: parts.map(({ group, count }) => ({ group, value: isShare ? count / rows.length : count })) }
    }
    switch (name) {
        case 'count_values':
            return { type: 'count', value: values.flatMap(listParts).length }
        case 'count_unique':
            return { type: 'count', value: new Set(values.flatMap(listParts)).size }
        case 'count_empty':
            return { type: 'count', value: rows.length - values.length }
        case 'count_not_empty':
            return { type: 'count', value: values.length }
        case 'percent_empty':
            return share(rows.length - values.length)
        case 'percent_not_empty':
            return share(values.length)
        case 'checked':
            return { type: 'count', value: checked }
        case 'unchecked':
            return { type: 'count', value: rows.length - checked }
        case 'percent_checked':
            return share(checked)
        default:
            return { type: 'count', value: rows.length }
    }
}
