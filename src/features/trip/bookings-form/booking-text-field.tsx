'use client'
'use no memo'

import type { ComponentProps, FC } from 'react'
import { type FieldPath, useFormContext, useFormState } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import type { BookingsFormInput, BookingsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFormField } from '@features/trip/form-field/trip-form-field'

export type BookingTextFieldProps = Pick<ComponentProps<typeof Input>, 'type' | 'placeholder' | 'className'> & {
    name: FieldPath<BookingsFormInput>
    label: string
    isRequired?: boolean
}

export const BookingTextField: FC<BookingTextFieldProps> = ({ name, label, isRequired = false, className, ...props }) => {
    const { control, register, getFieldState } = useFormContext<BookingsFormInput, unknown, BookingsFormValues>()
    const formState = useFormState({ control, name })

    return (
        <TripFormField
            htmlFor={`booking-${name.replaceAll('.', '-')}`}
            label={label}
            error={getFieldState(name, formState).error?.message}
            className={className}>
            {(controlProps) => <Input {...props} {...controlProps} {...register(name, isRequired ? undefined : EMPTY_TO_NULL)} />}
        </TripFormField>
    )
}
