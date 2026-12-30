'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import type { LodgingInput, LodgingValues } from '@entities/trip/trip/trip.validate'
import { createTripTextField } from '@features/trip/form-field/create-trip-text-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { lodgingsFormSchema, type LodgingsFormInput, type LodgingsFormValues } from '@features/trip/form/trip-form.schema'
import { SortableRowsSection } from '@features/trip/sortable-rows/sortable-rows-section'

export type LodgingsFormProps = {
    defaultValues: LodgingInput[]
    /** Resolves with the saved rows and their ids, and rejects when nothing was saved. */
    onSubmit: (values: LodgingValues[]) => Promise<LodgingInput[]>
}

const EMPTY_LODGING = {
    name: '',
    nameLocal: null,
    address: null,
    accessNote: null,
    checkIn: null,
    checkOut: null,
    url: null,
    note: null,
} satisfies LodgingInput

const LodgingTextField = createTripTextField<LodgingsFormInput>('lodging')

export const LodgingsForm: FC<LodgingsFormProps> = ({ defaultValues, onSubmit }) => {
    const t = useTranslations('tripEditor.lodgings')
    const form = useForm<LodgingsFormInput, unknown, LodgingsFormValues>({
        resolver: zodResolver(lodgingsFormSchema, FORM_ISSUE_OPTIONS),
        defaultValues: { items: defaultValues },
    })
    const { fields, append, move, remove } = useFieldArray({ control: form.control, name: 'items', keyName: 'fieldKey' })

    return (
        <TripForm form={form} label={t('title')} onSubmit={async ({ items }) => ({ items: await onSubmit(items) })}>
            <SortableRowsSection
                title={t('title')}
                description={t('description')}
                addLabel={t('add')}
                removeLabel={t('remove')}
                emptyText={t('empty')}
                rowKeys={fields.map(({ fieldKey }) => fieldKey)}
                onAdd={() => append(EMPTY_LODGING)}
                onMove={move}
                onRemove={remove}
                renderRow={(index) => (
                    <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                        <LodgingTextField name={`items.${index}.name`} label={t('name')} />
                        <LodgingTextField name={`items.${index}.nameLocal`} label={t('localName')} options={EMPTY_TO_NULL} />
                        <LodgingTextField
                            name={`items.${index}.checkIn`}
                            label={t('checkIn')}
                            options={EMPTY_TO_NULL}
                            placeholder='15:00'
                            inputClassName='font-mono'
                        />
                        <LodgingTextField
                            name={`items.${index}.checkOut`}
                            label={t('checkOut')}
                            options={EMPTY_TO_NULL}
                            placeholder='11:00'
                            inputClassName='font-mono'
                        />
                        <LodgingTextField name={`items.${index}.address`} label={t('address')} options={EMPTY_TO_NULL} className='sm:col-span-2' />
                        <LodgingTextField
                            name={`items.${index}.url`}
                            label={t('link')}
                            options={EMPTY_TO_NULL}
                            type='url'
                            placeholder='https://'
                            className='sm:col-span-2'
                        />
                        <LodgingTextField
                            name={`items.${index}.accessNote`}
                            label={t('access')}
                            options={EMPTY_TO_NULL}
                            placeholder={t('accessPlaceholder')}
                            className='sm:col-span-2'
                        />
                        <LodgingTextField name={`items.${index}.note`} label={t('note')} options={EMPTY_TO_NULL} className='sm:col-span-2' />
                    </div>
                )}
            />
        </TripForm>
    )
}
