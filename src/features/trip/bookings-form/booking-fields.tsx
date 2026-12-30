'use client'
'use no memo'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useFormContext, useFormState } from 'react-hook-form'
import { NativeSelect } from '@sharpening/core/components/native-select'
import { BookingTextField } from '@features/trip/bookings-form/booking-text-field'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import type { BookingsFormInput, BookingsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { BOOKING_PRIORITIES } from '@shared/trip/constants/trip'

export type BookingFieldsProps = { index: number }

export const BookingFields: FC<BookingFieldsProps> = ({ index }) => {
    const t = useTranslations('tripEditor.bookings')
    const { control, register, getFieldState } = useFormContext<BookingsFormInput, unknown, BookingsFormValues>()
    const priorityName = `items.${index}.priority` as const
    const formState = useFormState({ control, name: priorityName })

    return (
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
            <BookingTextField name={`items.${index}.title`} label={t('item')} className='lg:col-span-2' />
            <BookingTextField name={`items.${index}.whenLabel`} label={t('when')} options={EMPTY_TO_NULL} placeholder={t('whenPlaceholder')} />
            <TripFormField
                htmlFor={`booking-items-${index}-priority`}
                label={t('priority')}
                error={getFieldState(priorityName, formState).error?.message}>
                {(controlProps) => (
                    <NativeSelect {...controlProps} {...register(priorityName)}>
                        {BOOKING_PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>
                                {t(`priorities.${priority}`)}
                            </option>
                        ))}
                    </NativeSelect>
                )}
            </TripFormField>
            <BookingTextField
                name={`items.${index}.linkLabel`}
                label={t('linkLabel')}
                options={EMPTY_TO_NULL}
                placeholder={t('linkLabelPlaceholder')}
            />
            <BookingTextField
                name={`items.${index}.linkUrl`}
                label={t('linkUrl')}
                options={EMPTY_TO_NULL}
                type='url'
                placeholder='https://'
                className='lg:col-span-3'
            />
            <BookingTextField
                name={`items.${index}.actionNote`}
                label={t('action')}
                options={EMPTY_TO_NULL}
                placeholder={t('actionPlaceholder')}
                className='lg:col-span-2'
            />
            <BookingTextField
                name={`items.${index}.planStatus`}
                label={t('status')}
                options={EMPTY_TO_NULL}
                placeholder={t('statusPlaceholder')}
                className='lg:col-span-2'
            />
        </div>
    )
}
