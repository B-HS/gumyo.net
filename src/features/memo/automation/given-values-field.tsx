'use client'

import { Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { GivenValue, GivenValues } from '@entities/memo/automation/automation.schema'
import { type AutomationKind, createGiven, listGivenProperties, listGivenWays, readGivenWay } from '@entities/memo/automation/automation-draft'
import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { FixedValueField } from '@features/memo/automation/fixed-value-field'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { FormulaField } from '@features/memo/property-form/formula-field'
import { ActionMenu } from '@shared/ui/action-menu'
import { OptionSelect } from '@shared/ui/option-select'

type GivenValuesFieldProps = {
    /** Whose properties get something. */
    source: MemoSource
    values: GivenValues
    kind: AutomationKind
    /** What formulas read. */
    rowSource: MemoSource | undefined
    onChange: (values: GivenValues) => void
}

type GivenRowProps = Pick<GivenValuesFieldProps, 'kind' | 'rowSource'> & {
    property: MemoProperty
    given: GivenValue
    onChange: (given: GivenValue) => void
    onRemove: () => void
}

const GivenRow: FC<GivenRowProps> = ({ property, given, kind, rowSource, onChange, onRemove }) => {
    const t = useTranslations('memo.automation')
    const { today } = useMemoCalendar()

    const { name } = property
    const way = readGivenWay(given)

    return (
        <li className='flex flex-col gap-2 border-b border-border px-2.5 py-2'>
            <div className='flex items-center gap-1.5'>
                <span className='flex min-w-0 flex-1 items-center gap-2 text-xs'>
                    <PropertyIcon type={property.type} />
                    <span className='truncate leading-normal'>{name}</span>
                </span>
                <OptionSelect
                    aria-label={t('givenWay', { name })}
                    options={listGivenWays(property, kind).map((value) => ({ value, label: t(`way.${value}`) }))}
                    value={way}
                    onValueChange={(next) => onChange(createGiven(next, property, today))}
                    className='w-36 shrink-0'
                />
                <Button type='button' variant='ghost' size='icon-sm' aria-label={t('givenRemove', { name })} onClick={onRemove}>
                    <X aria-hidden='true' />
                </Button>
            </div>
            {way === 'fixed' ? <FixedValueField property={property} given={given} label={name} onChange={onChange} /> : null}
            {way === 'formula' && rowSource !== undefined && given !== null && 'formula' in given && typeof given.formula === 'string' ? (
                <FormulaField
                    source={rowSource}
                    propertyId={null}
                    expression={given.formula}
                    onChange={(expression) => onChange({ formula: expression })}
                />
            ) : null}
        </li>
    )
}

/** The properties that get something, one below the other. */
export const GivenValuesField: FC<GivenValuesFieldProps> = ({ source, values, kind, rowSource, onChange }) => {
    const t = useTranslations('memo.automation')
    const { today } = useMemoCalendar()

    const properties = listGivenProperties(listProperties(source))
    const given = properties.flatMap((property) => {
        const value = values[property.id]
        return value === undefined ? [] : [{ property, value }]
    })
    const free = properties.filter(({ id }) => values[id] === undefined)

    return (
        <div className='flex flex-col border border-border'>
            {given.length === 0 ? null : (
                <ul aria-label={t('given')} className='flex flex-col'>
                    {given.map(({ property, value }) => (
                        <GivenRow
                            key={property.id}
                            property={property}
                            given={value}
                            kind={kind}
                            rowSource={rowSource}
                            onChange={(next) => onChange({ ...values, [property.id]: next })}
                            onRemove={() => onChange(Object.fromEntries(Object.entries(values).filter(([id]) => id !== property.id)))}
                        />
                    ))}
                </ul>
            )}
            <ActionMenu
                align='start'
                trigger={
                    <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        disabled={free.length === 0}
                        className='justify-start px-2.5 text-muted-foreground'>
                        <Plus aria-hidden='true' />
                        {t('givenAdd')}
                    </Button>
                }
                items={free.map((property) => ({
                    key: property.id,
                    label: property.name,
                    icon: <PropertyIcon type={property.type} />,
                    onSelect: () => onChange({ ...values, [property.id]: createGiven('fixed', property, today) }),
                }))}
            />
        </div>
    )
}
