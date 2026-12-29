'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import {
    CALCULATION_FUNCTIONS,
    type MemoProperty,
    type MemoPropertyConfig,
    type MemoSource,
    type RollupFunction,
} from '@entities/memo/database/database.schema'
import { listProperties } from '@entities/memo/database/database-parts'
import { createMadeReader } from '@entities/memo/database/made-values'
import { listCalculations } from '@entities/memo/database/row-calculation'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { DateFormatFields } from '@features/memo/property-form/date-format-fields'
import { NumberFormatFields } from '@features/memo/property-form/number-format-fields'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type RollupFieldsProps = {
    source: MemoSource
    property: MemoProperty | null
    config: MemoPropertyConfig
    onChange: (config: MemoPropertyConfig) => void
}

const SHOWN = ['show_original', 'show_unique'] as const
const FOR_VIEWS: readonly RollupFunction[] = ['count_per_group', 'percent_per_group']

/** What of the rows behind a relation a rollup puts together, and how. */
export const RollupFields: FC<RollupFieldsProps> = ({ source, property, config, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { seeSource } = createMadeReader(pages, sources)

    const { rollup } = config
    const relations = listProperties(source).filter(({ type }) => type === 'relation')
    const findTarget = (relationId: string | undefined) =>
        sources.get(relations.find((relation) => relation.id === relationId)?.config.relation?.sourceId ?? '')
    const target = findTarget(rollup?.relationId)
    const choices = target === undefined ? [] : listProperties(target).filter((other) => other.id !== property?.id)

    const listFunctions = (propertyId: string | undefined): readonly RollupFunction[] => {
        const chosen = choices.find((choice) => choice.id === propertyId)
        const seen = target === undefined ? undefined : seeSource(target).properties.find((other) => other.id === propertyId)
        if (chosen === undefined || seen === undefined) return SHOWN
        const calculations = chosen.type === 'formula' ? CALCULATION_FUNCTIONS : listCalculations(seen)
        return [...SHOWN, ...calculations.filter((name) => !FOR_VIEWS.includes(name))]
    }

    const functions = listFunctions(rollup?.propertyId)
    const chooseRelation = (relationId: string) => {
        const title = findTarget(relationId)?.properties.find(({ type }) => type === 'title')
        onChange({ rollup: title === undefined ? undefined : { relationId, propertyId: title.id, function: 'show_original' } })
    }
    const change = (changes: Partial<NonNullable<typeof rollup>>) => {
        if (rollup === undefined) return
        const next = { ...rollup, ...changes }
        onChange({ rollup: listFunctions(next.propertyId).includes(next.function) ? next : { ...next, function: 'show_original' } })
    }

    if (relations.length === 0) return <p className='text-2xs leading-4 text-muted-foreground'>{t('database.rollupNeedsRelation')}</p>

    const hasNumbers = rollup !== undefined && !SHOWN.some((name) => name === rollup.function) && !['earliest', 'latest'].includes(rollup.function)

    return (
        <>
            <FormField label={t('database.rollupRelation')} htmlFor={`${id}-relation`}>
                <OptionSelect
                    id={`${id}-relation`}
                    placeholder={t('database.rollupRelationChoose')}
                    options={relations.map((relation) => ({ value: relation.id, label: relation.name }))}
                    value={rollup?.relationId ?? ''}
                    onValueChange={chooseRelation}
                />
            </FormField>
            {rollup === undefined ? null : (
                <div className='grid grid-cols-2 gap-3'>
                    <FormField label={t('database.rollupProperty')} htmlFor={`${id}-property`}>
                        <OptionSelect
                            id={`${id}-property`}
                            options={choices.map((choice) => ({ value: choice.id, label: choice.name }))}
                            value={rollup.propertyId}
                            onValueChange={(propertyId) => change({ propertyId })}
                        />
                    </FormField>
                    <FormField label={t('database.rollupFunction')} htmlFor={`${id}-function`}>
                        <OptionSelect
                            id={`${id}-function`}
                            options={functions.map((name) => ({ value: name, label: t(`database.calculation.${name}`) }))}
                            value={rollup.function}
                            onValueChange={(name) => change({ function: name })}
                        />
                    </FormField>
                </div>
            )}
            {hasNumbers ? <NumberFormatFields config={config} onChange={onChange} /> : null}
            {rollup?.function === 'earliest' || rollup?.function === 'latest' ? <DateFormatFields config={config} onChange={onChange} /> : null}
        </>
    )
}
