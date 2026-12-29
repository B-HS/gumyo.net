import { z } from 'zod'
import { type MemoProperty, type MemoRowFilter, type PropertyType, STATUS_GROUPS } from '@entities/memo/database/database.schema'
import { findSpanDays, readDayStart, readMoment, readMomentPeriod, type RowPeriod, rowSpanSchema } from '@entities/memo/database/row-period'
import { findOptions, ME, readOptionIds, readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { checkCondition, type MemoCalendar } from '@entities/memo/filter/filter'
import { readCondition, readGroup } from '@entities/memo/filter/filter.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDateOnly } from '@shared/lib/date-only'

const rowRuleSchema = z.object({
    propertyId: z.string(),
    operator: z.string(),
    value: z.unknown().optional(),
    /** Which end of a period in a date counts. */
    side: z.enum(['start', 'end', 'any']).optional(),
})

/** A condition for one property. Its type tells which operators there are. */
export type RowRule = z.output<typeof rowRuleSchema>

/** What rows are compared with. `me` is the id of the user, who is called `me` in conditions. */
export type RowContext = { properties: readonly MemoProperty[]; calendar: MemoCalendar; me: string | null }

type RowTest = (page: MemoPage) => boolean
type ValueTest = (value: MemoValue | null) => boolean

const nothingSchema = z.object({ operator: z.enum(['empty', 'not_empty']) })
const textTestSchema = z.union([
    nothingSchema,
    z.object({ operator: z.enum(['is', 'is_not', 'contains', 'not_contains', 'starts_with', 'ends_with']), value: z.string().min(1) }),
])
const numberTestSchema = z.union([nothingSchema, z.object({ operator: z.enum(['=', '!=', '>', '<', '>=', '<=']), value: z.number() })])
const setTestSchema = z.union([nothingSchema, z.object({ operator: z.enum(['any_of', 'all_of', 'none_of']), value: z.array(z.string()).min(1) })])
const groupTestSchema = z.object({ operator: z.enum(['group_any_of', 'group_none_of']), value: z.array(z.enum(STATUS_GROUPS)) })
const flagTestSchema = z.object({ operator: z.literal('is'), value: z.boolean() })
const momentSchema = z.union([z.iso.date(), z.iso.datetime()])
const dateTestSchema = z.union([
    z.object({ operator: z.enum(['is', 'before', 'after', 'on_or_before', 'on_or_after']), value: momentSchema }),
    z.object({ operator: z.literal('between'), value: z.tuple([momentSchema, momentSchema]) }),
    z.object({ operator: z.literal('within'), value: rowSpanSchema }),
])

type DateTest = z.output<typeof dateTestSchema>

export const readRowRule = (rule: unknown): RowRule | null => rowRuleSchema.safeParse(rule).data ?? null

const createPresenceTest =
    (operator: 'empty' | 'not_empty', isEmpty: ValueTest): ValueTest =>
    (value) =>
        isEmpty(value) === (operator === 'empty')

const isNothing: ValueTest = (value) => value === null

const createTextTest = (rule: RowRule): ValueTest | null => {
    const { data } = textTestSchema.safeParse(rule)
    if (data === undefined) return null
    if (!('value' in data)) return createPresenceTest(data.operator, (value) => readText(value) === '')
    const wanted = data.value.toLowerCase()
    const tests = {
        is: (text: string) => text === wanted,
        is_not: (text: string) => text !== wanted,
        contains: (text: string) => text.includes(wanted),
        not_contains: (text: string) => !text.includes(wanted),
        starts_with: (text: string) => text.startsWith(wanted),
        ends_with: (text: string) => text.endsWith(wanted),
    }
    return (value) => tests[data.operator](readText(value).toLowerCase())
}

const createNumberTest = (rule: RowRule): ValueTest | null => {
    const { data } = numberTestSchema.safeParse(rule)
    if (data === undefined) return null
    if (!('value' in data)) return createPresenceTest(data.operator, isNothing)
    const wanted = data.value
    const tests = {
        '=': (number: number) => number === wanted,
        '!=': (number: number) => number !== wanted,
        '>': (number: number) => number > wanted,
        '<': (number: number) => number < wanted,
        '>=': (number: number) => number >= wanted,
        '<=': (number: number) => number <= wanted,
    }
    /** Rows without a number have another one, too. */
    return (value) => (value !== null && 'number' in value ? tests[data.operator](value.number) : data.operator === '!=')
}

const createSetTest = (rule: RowRule, readIds: (value: MemoValue | null) => readonly string[], toId = (id: string) => id): ValueTest | null => {
    const { data } = setTestSchema.safeParse(rule)
    if (data === undefined) return null
    if (!('value' in data)) return createPresenceTest(data.operator, (value) => readIds(value).length === 0)
    const wanted = data.value.map(toId)
    return (value) => {
        const ids = readIds(value).map(toId)
        if (data.operator === 'all_of') return wanted.every((id) => ids.includes(id))
        return wanted.some((id) => ids.includes(id)) === (data.operator === 'any_of')
    }
}

const createGroupTest = (rule: RowRule, property: MemoProperty): ValueTest | null => {
    const { data } = groupTestSchema.safeParse(rule)
    if (data === undefined) return null
    return (value) =>
        findOptions(property, value).some(({ group }) => group !== null && data.value.includes(group)) === (data.operator === 'group_any_of')
}

const readPeriod = (test: DateTest, calendar: MemoCalendar, hasTime: boolean): RowPeriod => {
    const everything = { from: Number.NEGATIVE_INFINITY, to: Number.POSITIVE_INFINITY }
    if (test.operator === 'within') {
        const [first, next] = findSpanDays(test.value, calendar)
        return { from: readDayStart(first, hasTime), to: readDayStart(next, hasTime) }
    }
    if (test.operator === 'between') return { from: readMomentPeriod(test.value[0], hasTime).from, to: readMomentPeriod(test.value[1], hasTime).to }
    const { from, to } = readMomentPeriod(test.value, hasTime)
    switch (test.operator) {
        case 'is':
            return { from, to }
        case 'before':
            return { ...everything, to: from }
        case 'after':
            return { ...everything, from: to }
        case 'on_or_before':
            return { ...everything, to }
        case 'on_or_after':
            return { ...everything, from }
    }
}

const createDateTest = (rule: RowRule, calendar: MemoCalendar, canBeEmpty: boolean): ValueTest | null => {
    const presence = nothingSchema.safeParse(rule).data
    if (presence !== undefined && canBeEmpty) return createPresenceTest(presence.operator, isNothing)
    const { data } = dateTestSchema.safeParse(rule)
    if (data === undefined) return null
    const periods = { days: readPeriod(data, calendar, false), times: readPeriod(data, calendar, true) }
    return (value) => {
        if (value === null || !('date' in value)) return false
        const { from, to } = value.date
        const period = isDateOnly(from) ? periods.days : periods.times
        const isIn = (moment: number) => moment >= period.from && moment < period.to
        const end = readMoment(to ?? from)
        if (rule.side === 'any') return end >= period.from && readMoment(from) < period.to
        return isIn(rule.side === 'end' ? end : readMoment(from))
    }
}

const TEXT_TYPES: readonly PropertyType[] = ['title', 'text', 'url', 'email', 'phone']

const readPeople = (value: MemoValue | null) => (value !== null && 'person' in value ? value.person : [])
const readRelated = (value: MemoValue | null) => (value !== null && 'relation' in value ? value.relation : [])

const createValueTest = (rule: RowRule, property: MemoProperty, { calendar, me }: RowContext): ValueTest | null => {
    const { type } = property
    if (TEXT_TYPES.includes(type)) return createTextTest(rule)
    switch (type) {
        case 'number':
        case 'unique_id':
            return createNumberTest(rule)
        case 'checkbox': {
            const { data } = flagTestSchema.safeParse(rule)
            return data === undefined ? null : (value) => (value !== null && 'checkbox' in value && value.checkbox) === data.value
        }
        case 'select':
        case 'multi_select':
            return createSetTest(rule, readOptionIds)
        case 'status':
            return createGroupTest(rule, property) ?? createSetTest(rule, readOptionIds)
        case 'person':
        case 'created_by':
        case 'edited_by':
            return createSetTest(rule, readPeople, (id) => (id === me ? ME : id))
        case 'date':
            return createDateTest(rule, calendar, true)
        case 'created_time':
        case 'edited_time':
            return createDateTest(rule, calendar, false)
        case 'files': {
            const { data } = nothingSchema.safeParse(rule)
            return data === undefined ? null : createPresenceTest(data.operator, isNothing)
        }
        case 'relation':
            return createSetTest(rule, readRelated)
        default:
            return null
    }
}

/** Whether a condition says something that its property understands. */
export const isRowRuleComplete = (rule: RowRule, context: RowContext) => {
    const property = context.properties.find(({ id }) => id === rule.propertyId)
    return property !== undefined && createValueTest(rule, property, context) !== null
}

const createRuleTest = (rule: unknown, context: RowContext): RowTest | null => {
    const own = readRowRule(rule)
    if (own !== null) {
        const property = context.properties.find(({ id }) => id === own.propertyId)
        const test = property === undefined ? null : createValueTest(own, property, context)
        return property === undefined || test === null ? null : (page) => test(readRowValue(page, property))
    }
    const condition = readCondition(rule)
    if (condition !== null) return (page) => checkCondition(page, condition, context.calendar) ?? true
    const group = readGroup(rule)
    if (group === null) return null
    const test = createRowTest(group, context)
    return group.conditions.length > 0 && test === null ? null : test
}

/**
 * Tells for each row whether it fits. Conditions that do not go with their property do not count, as if they were not there.
 * `null` means that nothing is asked for, so that every row fits.
 */
export const createRowTest = ({ match, conditions }: MemoRowFilter, context: RowContext): RowTest | null => {
    const tests = conditions.flatMap((rule) => createRuleTest(rule, context) ?? [])
    if (tests.length === 0) return null
    return (page) => (match === 'all' ? tests.every((test) => test(page)) : tests.some((test) => test(page)))
}
