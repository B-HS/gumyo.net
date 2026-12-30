'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { DayTextField } from '@features/trip/day-form/day-text-field'
import { FORM_GRID_CLASS } from '@features/trip/form/form-value'
import type { DayFactInput } from '@features/trip/form/trip-form.schema'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

const EMPTY_FACT = { label: '', value: '' } satisfies DayFactInput

export const DayFactFields: FC = () => {
    const t = useTranslations('tripEditor.day')
    const { control } = useFormContext<DayInput, unknown, DayValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'facts', keyName: 'fieldKey' })

    return (
        <SortableRowsSection
            title={t('factsTitle')}
            addLabel={t('addFact')}
            removeLabel={t('removeFact')}
            rowKeys={fields.map(({ fieldKey }) => fieldKey)}
            onAdd={() => append(EMPTY_FACT)}
            onRemove={remove}
            onMove={move}
            renderRow={(index) => (
                <div className={FORM_GRID_CLASS}>
                    <DayTextField name={`facts.${index}.label`} label={t('factLabel')} />
                    <DayTextField name={`facts.${index}.value`} label={t('factValue')} />
                </div>
            )}
        />
    )
}
