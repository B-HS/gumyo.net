'use client'

import { ListPlus, Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, MemoRowFilter } from '@entities/memo/database/database.schema'
import { readRowRule, type RowRule } from '@entities/memo/database/row-filter'
import {
    changeOperator,
    createRowRule,
    getRuleValueKind,
    isRowOperator,
    listOperators,
    MAX_FILTER_DEPTH,
} from '@entities/memo/database/row-rule-fields'
import { readCondition, readGroup } from '@entities/memo/filter/filter.schema'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { RuleValueField } from '@features/memo/row-filter/rule-value-field'
import { useRuleLabel } from '@features/memo/row-filter/use-rule-label'
import { ActionMenu } from '@shared/ui/action-menu'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'

type FilterEditorProps = {
    label: string
    filter: MemoRowFilter
    properties: readonly MemoProperty[]
    depth?: number
    onChange: (filter: MemoRowFilter) => void
}

type RuleRowProps = {
    condition: unknown
    properties: readonly MemoProperty[]
    depth: number
    onChange: (condition: unknown) => void
    onRemove: () => void
}

const SEVERAL = 2

const listFilterable = (properties: readonly MemoProperty[]) => properties.filter((property) => listOperators(property).length > 0)

const PropertyRule: FC<{ rule: RowRule; property: MemoProperty; properties: readonly MemoProperty[]; onChange: (rule: RowRule) => void }> = ({
    rule,
    property,
    properties,
    onChange,
}) => {
    const t = useTranslations('memo')
    const { today } = useMemoCalendar()
    const { getOperatorLabel } = useRuleLabel()

    return (
        <>
            <OptionSelect
                aria-label={t('database.ruleProperty')}
                options={listFilterable(properties).map(({ id, name }) => ({ value: id, label: name }))}
                value={property.id}
                onValueChange={(id) => {
                    const next = properties.find((other) => other.id === id)
                    if (next !== undefined) onChange(createRowRule(next, today))
                }}
                className='min-w-0 flex-1'
            />
            <OptionSelect
                aria-label={t('database.ruleOperator')}
                options={listOperators(property).map((operator) => ({ value: operator, label: getOperatorLabel(operator) }))}
                value={isRowOperator(property, rule.operator) ? rule.operator : ''}
                onValueChange={(operator) => onChange(changeOperator(rule, operator, property, today))}
                className='min-w-0 flex-1'
            />
        </>
    )
}

const RuleRow: FC<RuleRowProps> = ({ condition, properties, depth, onChange, onRemove }) => {
    const t = useTranslations('memo')
    const { getRuleLabel } = useRuleLabel()

    const rule = readRowRule(condition)
    const property = listFilterable(properties).find(({ id }) => id === rule?.propertyId)
    const group = rule === null && readCondition(condition) === null ? readGroup(condition) : null

    const remove = (
        <Button type='button' variant='ghost' size='icon-sm' aria-label={t('conditionRemove')} onClick={onRemove}>
            <X aria-hidden='true' />
        </Button>
    )

    if (group !== null && depth < MAX_FILTER_DEPTH)
        return (
            <li className='flex items-start gap-1 border-b border-border py-2 ps-3 pe-2'>
                <div className='min-w-0 flex-1 border border-border'>
                    <FilterEditor label={t('database.ruleGroup')} filter={group} properties={properties} depth={depth + 1} onChange={onChange} />
                </div>
                {remove}
            </li>
        )

    return (
        <li data-slot='rule-row' className='flex flex-col gap-2 border-b border-border py-2 ps-3 pe-2'>
            <div className='flex items-center gap-1.5'>
                {rule === null || property === undefined ? (
                    <span className='min-w-0 flex-1 truncate text-xs leading-normal'>{getRuleLabel(condition, properties)}</span>
                ) : (
                    <PropertyRule rule={rule} property={property} properties={properties} onChange={onChange} />
                )}
                {remove}
            </div>
            {rule === null ||
            property === undefined ||
            (getRuleValueKind(property, rule.operator) === 'none' && property.type !== 'person') ? null : (
                <RuleValueField rule={rule} property={property} onChange={(value) => onChange({ ...rule, value })} />
            )}
        </li>
    )
}

/** Conditions for the rows of a database, with groups of them inside. The caller decides what to do with those that are not finished yet. */
export const FilterEditor: FC<FilterEditorProps> = ({ label, filter: { match, conditions }, properties, depth = 1, onChange }) => {
    const t = useTranslations('memo')
    const { today } = useMemoCalendar()

    const add = (condition: unknown) => onChange({ match, conditions: [...conditions, condition] })

    return (
        <div className='flex min-w-0 flex-col'>
            {conditions.length >= SEVERAL ? (
                <div className='border-b border-border px-3 py-2'>
                    <SegmentedControl
                        aria-label={t('conditionMatch')}
                        options={[
                            { value: 'all', label: t('conditionMatchAll') },
                            { value: 'any', label: t('conditionMatchAny') },
                        ]}
                        value={match}
                        onChange={(next) => onChange({ match: next, conditions })}
                        isFullWidth
                    />
                </div>
            ) : null}
            {conditions.length > 0 ? (
                <ul aria-label={label}>
                    {conditions.map((condition, index) => (
                        <RuleRow
                            key={index}
                            condition={condition}
                            properties={properties}
                            depth={depth}
                            onChange={(next) => onChange({ match, conditions: conditions.with(index, next) })}
                            onRemove={() => onChange({ match, conditions: conditions.toSpliced(index, 1) })}
                        />
                    ))}
                </ul>
            ) : null}
            <div className={cn('flex min-h-9 flex-wrap items-center gap-1 px-1.5', depth > 1 && 'min-h-8')}>
                <ActionMenu
                    align='start'
                    trigger={
                        <Button type='button' variant='ghost' size='sm'>
                            <Plus aria-hidden='true' />
                            {t('conditionAdd')}
                        </Button>
                    }
                    items={listFilterable(properties).map((property) => ({
                        key: property.id,
                        label: property.name,
                        icon: <PropertyIcon type={property.madeBy ?? property.type} />,
                        onSelect: () => add(createRowRule(property, today)),
                    }))}
                />
                {depth < MAX_FILTER_DEPTH ? (
                    <Button type='button' variant='ghost' size='sm' onClick={() => add({ match: 'any', conditions: [] })}>
                        <ListPlus aria-hidden='true' />
                        {t('database.ruleGroupAdd')}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}
