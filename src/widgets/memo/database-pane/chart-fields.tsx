'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { getChart, listMeasures } from '@entities/memo/database/chart'
import {
    CHART_SORTS,
    CHART_STACKS,
    CHART_TYPES,
    type MemoCalculation,
    type MemoChart,
    type MemoProperty,
    type MemoView,
} from '@entities/memo/database/database.schema'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useCalculatedText } from '@features/memo/database-view/use-calculated-text'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type ChartFieldsProps = {
    view: MemoView
    properties: readonly MemoProperty[]
    /** Whether each bar is made of several parts. */
    isSplit: boolean
}

const ROWS = ''

/** A number is mostly added up, and of anything else only the filled ones are counted. */
const chooseFunction = (property: MemoProperty): MemoCalculation['function'] => {
    if (property.type === 'number') return 'sum'
    return property.type === 'checkbox' ? 'checked' : 'count_not_empty'
}

/** What a chart counts and how it draws that. */
export const ChartFields: FC<ChartFieldsProps> = ({ view, properties, isSplit }) => {
    const id = useId()
    const t = useTranslations('memo.chart')
    const { getFunctionName } = useCalculatedText()
    const { changeViewConfig } = useStructureCommands()

    const chart = getChart(view)
    const save = (changes: Partial<MemoChart>) => changeViewConfig(view, { chart: { ...chart, ...changes } })
    const measured = properties.find((property) => property.id === chart.value?.propertyId)
    const isStacked = isSplit && (chart.type === 'column' || chart.type === 'bar')

    const measure = (propertyId: string) => {
        const property = properties.find((other) => other.id === propertyId)
        save({ value: property === undefined ? null : { propertyId, function: chooseFunction(property) } })
    }

    return (
        <>
            <FormField label={t('type')} htmlFor={`${id}-type`}>
                <OptionSelect
                    id={`${id}-type`}
                    options={CHART_TYPES.map((type) => ({ value: type, label: t(`typeOption.${type}`) }))}
                    value={chart.type}
                    onValueChange={(type) => save({ type })}
                />
            </FormField>
            <FormField label={t('value')} htmlFor={`${id}-value`}>
                <OptionSelect
                    id={`${id}-value`}
                    options={[
                        { value: ROWS, label: t('rows') },
                        ...properties
                            .filter((property) => property.type !== 'title' && listMeasures(property).length > 0)
                            .map((property) => ({ value: property.id, label: property.name })),
                    ]}
                    value={measured?.id ?? ROWS}
                    onValueChange={measure}
                />
            </FormField>
            {measured === undefined || !chart.value ? null : (
                <FormField label={t('calculation')} htmlFor={`${id}-function`}>
                    <OptionSelect
                        id={`${id}-function`}
                        options={listMeasures(measured).map((name) => ({ value: name, label: getFunctionName(name) }))}
                        value={chart.value.function}
                        onValueChange={(name) => save({ value: { propertyId: measured.id, function: name } })}
                    />
                </FormField>
            )}
            {isStacked ? (
                <FormField label={t('stack')} htmlFor={`${id}-stack`}>
                    <OptionSelect
                        id={`${id}-stack`}
                        options={CHART_STACKS.map((stack) => ({ value: stack, label: t(`stackOption.${stack}`) }))}
                        value={chart.stack}
                        onValueChange={(stack) => save({ stack })}
                    />
                </FormField>
            ) : null}
            {chart.type === 'number' ? null : (
                <FormField label={t('sort')} htmlFor={`${id}-sort`}>
                    <OptionSelect
                        id={`${id}-sort`}
                        options={CHART_SORTS.map((sort) => ({ value: sort, label: t(`sortOption.${sort}`) }))}
                        value={chart.sort}
                        onValueChange={(sort) => save({ sort })}
                    />
                </FormField>
            )}
        </>
    )
}
