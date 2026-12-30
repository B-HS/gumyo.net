import type { MemoProperty, MemoRowFilter, PropertyType } from '@entities/memo/database/database.schema'
import { isRowRuleComplete, readRowRule, type RowContext, type RowRule } from '@entities/memo/database/row-filter'
import { type RowSpan, rowSpanSchema } from '@entities/memo/database/row-period'
import { hasOptions, ME } from '@entities/memo/database/row-value'
import { readCondition, readGroup } from '@entities/memo/filter/filter.schema'

const TEXT_OPERATORS = ['contains', 'not_contains', 'is', 'is_not', 'starts_with', 'ends_with', 'not_empty', 'empty'] as const
const NUMBER_OPERATORS = ['=', '!=', '>', '<', '>=', '<=', 'not_empty', 'empty'] as const
const ONE_OPERATORS = ['any_of', 'none_of', 'not_empty', 'empty'] as const
const SEVERAL_OPERATORS = ['any_of', 'all_of', 'none_of', 'not_empty', 'empty'] as const
const DATE_OPERATORS = ['within', 'is', 'before', 'after', 'on_or_before', 'on_or_after', 'between', 'not_empty', 'empty'] as const
const PRESENCE_OPERATORS = ['not_empty', 'empty'] as const

export type RowOperator =
    | (typeof TEXT_OPERATORS)[number]
    | (typeof NUMBER_OPERATORS)[number]
    | (typeof SEVERAL_OPERATORS)[number]
    | (typeof DATE_OPERATORS)[number]
    | 'group_any_of'
    | 'group_none_of'

/** What a condition compares with, which decides how the user writes it. */
export type RuleValueKind = 'none' | 'text' | 'number' | 'flag' | 'options' | 'rows' | 'people' | 'groups' | 'day' | 'days' | 'span'

/** How deep groups of conditions can be inside of each other. */
export const MAX_FILTER_DEPTH = 3

export const SPAN_PRESETS: readonly RowSpan[] = [
    { this: 'day' },
    { this: 'week' },
    { this: 'month' },
    { this: 'year' },
    { last: 7, unit: 'day' },
    { last: 30, unit: 'day' },
    { next: 7, unit: 'day' },
    { next: 30, unit: 'day' },
]

const OPERATORS: Partial<Record<PropertyType, readonly RowOperator[]>> = {
    title: TEXT_OPERATORS,
    text: TEXT_OPERATORS,
    url: TEXT_OPERATORS,
    email: TEXT_OPERATORS,
    phone: TEXT_OPERATORS,
    place: TEXT_OPERATORS,
    number: NUMBER_OPERATORS,
    unique_id: NUMBER_OPERATORS,
    checkbox: ['is'],
    select: ONE_OPERATORS,
    status: ['any_of', 'none_of', 'group_any_of', 'group_none_of', 'not_empty', 'empty'],
    multi_select: SEVERAL_OPERATORS,
    person: ['any_of', 'none_of', 'not_empty', 'empty'],
    date: DATE_OPERATORS,
    created_time: DATE_OPERATORS.slice(0, -PRESENCE_OPERATORS.length),
    edited_time: DATE_OPERATORS.slice(0, -PRESENCE_OPERATORS.length),
    files: PRESENCE_OPERATORS,
    relation: SEVERAL_OPERATORS,
    verification: PRESENCE_OPERATORS,
}

/** The operators that the app offers for a property, the most common one first. */
export const listOperators = ({ type }: MemoProperty): readonly RowOperator[] => OPERATORS[type] ?? []

export const isRowOperator = (property: MemoProperty, operator: string): operator is RowOperator =>
    listOperators(property).some((other) => other === operator)

export const getRuleValueKind = (property: MemoProperty, operator: string): RuleValueKind => {
    if (operator === 'empty' || operator === 'not_empty') return 'none'
    if (property.type === 'person') return 'people'
    if (operator === 'within') return 'span'
    if (operator === 'between') return 'days'
    if (operator.startsWith('group_')) return 'groups'
    if (property.type === 'checkbox') return 'flag'
    if (hasOptions(property)) return 'options'
    if (property.type === 'relation') return 'rows'
    if (property.type === 'number' || property.type === 'unique_id') return 'number'
    return listOperators(property).some((other) => other === 'within') ? 'day' : 'text'
}

const createRuleValue = (property: MemoProperty, operator: string, today: string): unknown => {
    switch (getRuleValueKind(property, operator)) {
        case 'none':
            return undefined
        case 'people':
            return [ME]
        case 'text':
            return ''
        case 'number':
            return undefined
        case 'flag':
            return true
        case 'options':
        case 'rows':
        case 'groups':
            return []
        case 'day':
            return today
        case 'days':
            return [today, today]
        case 'span':
            return SPAN_PRESETS[1]
    }
}

export const createRowRule = (property: MemoProperty, today: string): RowRule => {
    const operator = listOperators(property)[0] ?? 'not_empty'
    return { propertyId: property.id, operator, value: createRuleValue(property, operator, today) }
}

/** Keeps what the user has written as long as the new operator compares with the same kind of thing. */
export const changeOperator = (rule: RowRule, operator: RowOperator, property: MemoProperty, today: string): RowRule => {
    const isSame = getRuleValueKind(property, rule.operator) === getRuleValueKind(property, operator)
    return { ...rule, operator, value: isSame ? rule.value : createRuleValue(property, operator, today) }
}

export const readSpan = (value: unknown): RowSpan | null => rowSpanSchema.safeParse(value).data ?? null

/** Leaves out what the user has begun but not finished. Conditions that the app does not know stay. */
export const pickCompleteRules = ({ match, conditions }: MemoRowFilter, context: RowContext): MemoRowFilter => ({
    match,
    conditions: conditions.flatMap((condition) => {
        const rule = readRowRule(condition)
        if (rule !== null) {
            const property = context.properties.find(({ id }) => id === rule.propertyId)
            return property === undefined || listOperators(property).length === 0 || isRowRuleComplete(rule, context) ? [condition] : []
        }
        const group = readCondition(condition) === null ? readGroup(condition) : null
        if (group === null) return [condition]
        const inside = pickCompleteRules(group, context)
        return inside.conditions.length === 0 ? [] : [inside]
    }),
})
