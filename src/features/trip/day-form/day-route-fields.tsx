'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { DayTextField } from '@features/trip/day-form/day-text-field'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import type { RouteInput } from '@features/trip/form/trip-form.schema'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

const EMPTY_ROUTE = { origin: '', destination: '', minutes: 0, pathText: null, formula: null } satisfies RouteInput

export const DayRouteFields: FC = () => {
    const t = useTranslations('tripEditor.day')
    const { control } = useFormContext<DayInput, unknown, DayValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'routes', keyName: 'fieldKey' })

    return (
        <SortableRowsSection
            title={t('routesTitle')}
            addLabel={t('addRoute')}
            removeLabel={t('removeRoute')}
            rowKeys={fields.map(({ fieldKey }) => fieldKey)}
            onAdd={() => append(EMPTY_ROUTE)}
            onRemove={remove}
            onMove={move}
            renderRow={(index) => (
                <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                    <DayTextField name={`routes.${index}.origin`} label={t('origin')} />
                    <DayTextField name={`routes.${index}.destination`} label={t('arrival')} />
                    <DayTextField
                        name={`routes.${index}.minutes`}
                        label={t('minutes')}
                        options={{ valueAsNumber: true }}
                        type='number'
                        min={0}
                        inputClassName='font-mono tabular-nums'
                    />
                    <DayTextField
                        name={`routes.${index}.formula`}
                        label={t('formula')}
                        options={EMPTY_TO_NULL}
                        placeholder={t('formulaPlaceholder')}
                    />
                    <DayTextField
                        name={`routes.${index}.pathText`}
                        label={t('routeDescription')}
                        options={EMPTY_TO_NULL}
                        placeholder={t('routePlaceholder')}
                        className='sm:col-span-2 lg:col-span-4'
                    />
                </div>
            )}
        />
    )
}
