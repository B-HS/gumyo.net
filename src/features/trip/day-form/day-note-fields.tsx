'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { DayTextField } from '@features/trip/day-form/day-text-field'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import type { DayNoteInput } from '@features/trip/form/trip-form.schema'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

const EMPTY_NOTE = { leading: null, linkLabel: null, linkUrl: null, trailing: null } satisfies DayNoteInput

export const DayNoteFields: FC = () => {
    const t = useTranslations('tripEditor.day')
    const { control } = useFormContext<DayInput, unknown, DayValues>()
    const { fields, append, move, remove } = useFieldArray({ control, name: 'notes', keyName: 'fieldKey' })

    return (
        <SortableRowsSection
            title={t('notesTitle')}
            addLabel={t('addNote')}
            removeLabel={t('removeNote')}
            rowKeys={fields.map(({ fieldKey }) => fieldKey)}
            onAdd={() => append(EMPTY_NOTE)}
            onRemove={remove}
            onMove={move}
            renderRow={(index) => (
                <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                    <DayTextField name={`notes.${index}.leading`} label={t('leading')} options={EMPTY_TO_NULL} className='sm:col-span-2' />
                    <DayTextField name={`notes.${index}.linkLabel`} label={t('linkLabel')} options={EMPTY_TO_NULL} />
                    <DayTextField name={`notes.${index}.linkUrl`} label={t('linkUrl')} options={EMPTY_TO_NULL} type='url' placeholder='https://' />
                    <DayTextField
                        name={`notes.${index}.trailing`}
                        label={t('trailing')}
                        options={EMPTY_TO_NULL}
                        className='sm:col-span-2 lg:col-span-4'
                    />
                </div>
            )}
        />
    )
}
