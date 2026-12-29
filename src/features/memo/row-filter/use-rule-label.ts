'use client'

import { useTranslations } from 'next-intl'
import { type MemoProperty, STATUS_GROUPS } from '@entities/memo/database/database.schema'
import { readRowRule } from '@entities/memo/database/row-filter'
import { type RowSpan, toDay } from '@entities/memo/database/row-period'
import { getRuleValueKind, isRowOperator, readSpan, type RowOperator } from '@entities/memo/database/row-rule-fields'
import { readCondition, readGroup } from '@entities/memo/filter/filter.schema'
import { useConditionLabel } from '@features/memo/memo-condition/use-condition-label'
import { useValueText } from '@features/memo/database/use-value-text'
import { usePersonName } from '@features/memo/people/use-person-name'
import { formatDateOnly } from '@shared/lib/date-only'

const OPERATOR_KEYS = {
    'contains': 'contains',
    'not_contains': 'notContains',
    'is': 'is',
    'is_not': 'isNot',
    'starts_with': 'startsWith',
    'ends_with': 'endsWith',
    'empty': 'empty',
    'not_empty': 'notEmpty',
    '=': 'equals',
    '!=': 'notEquals',
    '>': 'more',
    '<': 'less',
    '>=': 'atLeast',
    '<=': 'atMost',
    'any_of': 'anyOf',
    'all_of': 'allOf',
    'none_of': 'noneOf',
    'group_any_of': 'groupAnyOf',
    'group_none_of': 'groupNoneOf',
    'before': 'before',
    'after': 'after',
    'on_or_before': 'until',
    'on_or_after': 'since',
    'between': 'between',
    'within': 'within',
} as const satisfies Record<RowOperator, string>

const LIST_SEPARATOR = ', '
const PERIOD_SEPARATOR = ' – '

const readList = (value: unknown): readonly string[] => (Array.isArray(value) ? value.filter((part) => typeof part === 'string') : [])

/** Words the conditions of a database, such as "Status: Done". */
export const useRuleLabel = () => {
    const t = useTranslations('memo')
    const getConditionLabel = useConditionLabel()
    const { writePage } = useValueText()
    const namePerson = usePersonName()

    const getSpanLabel = (span: RowSpan) => {
        if ('this' in span) return t('database.spanThis', { unit: span.this })
        if ('last' in span) return t('database.spanLast', { count: span.last, unit: span.unit })
        return t('database.spanNext', { count: span.next, unit: span.unit })
    }

    const writeValue = (property: MemoProperty, operator: string, value: unknown) => {
        const list = readList(value)
        switch (getRuleValueKind(property, operator)) {
            case 'none':
                return ''
            case 'people':
                return list.map(namePerson).join(LIST_SEPARATOR)
            case 'flag':
                return t(value === true ? 'database.checked' : 'database.unchecked')
            case 'options':
                return property.options
                    .filter(({ id }) => list.includes(id))
                    .map(({ name }) => name)
                    .join(LIST_SEPARATOR)
            case 'rows':
                return list.map(writePage).join(LIST_SEPARATOR)
            case 'groups':
                return STATUS_GROUPS.filter((group) => list.includes(group))
                    .map((group) => t(`database.statusGroup.${group}`))
                    .join(LIST_SEPARATOR)
            case 'day':
                return typeof value === 'string' ? formatDateOnly(toDay(value)) : ''
            case 'days':
                return list.map((day) => formatDateOnly(toDay(day))).join(PERIOD_SEPARATOR)
            case 'span': {
                const span = readSpan(value)
                return span === null ? '' : getSpanLabel(span)
            }
            default:
                return `${value ?? ''}`
        }
    }

    const getOperatorLabel = (operator: RowOperator) => t(`database.operator.${OPERATOR_KEYS[operator]}`)

    const getRuleLabel = (condition: unknown, properties: readonly MemoProperty[]): string => {
        const rule = readRowRule(condition)
        if (rule !== null) {
            const property = properties.find(({ id }) => id === rule.propertyId)
            if (property === undefined || !isRowOperator(property, rule.operator)) return t('conditionUnknown')
            const value = writeValue(property, rule.operator, rule.value)
            return t(`database.rule.${OPERATOR_KEYS[rule.operator]}`, { name: property.name, value })
        }
        const known = readCondition(condition)
        if (known !== null) return getConditionLabel(known)
        const group = readGroup(condition)
        if (group === null) return t('conditionUnknown')
        const parts = group.conditions.map((part) => getRuleLabel(part, properties))
        return parts.join(t(group.match === 'any' ? 'database.ruleOr' : 'database.ruleAnd'))
    }

    return { getRuleLabel, getOperatorLabel, getSpanLabel }
}
