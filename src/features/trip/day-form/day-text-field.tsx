'use client'
'use no memo'

import type { ComponentProps, FC, ReactNode } from 'react'
import { type FieldPath, type RegisterOptions, useFormContext, useFormState } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'

export type DayTextFieldProps = Pick<ComponentProps<typeof Input>, 'type' | 'min' | 'placeholder'> & {
    name: FieldPath<DayInput>
    label: string
    options?: Pick<RegisterOptions<DayInput>, 'setValueAs'> | { valueAsNumber: true }
    isMultiline?: boolean
    end?: ReactNode
    className?: string
    inputClassName?: string
}

const TEXTAREA_CLASS = 'field-sizing-content max-h-80 resize-none'

export const DayTextField: FC<DayTextFieldProps> = ({
    name,
    label,
    options,
    isMultiline = false,
    end,
    className,
    inputClassName,
    placeholder,
    ...props
}) => {
    const { control, register, getFieldState } = useFormContext<DayInput, unknown, DayValues>()
    const formState = useFormState({ control, name })

    return (
        <TripFormField
            htmlFor={`day-${name.replaceAll('.', '-')}`}
            label={label}
            error={getFieldState(name, formState).error?.message}
            className={className}>
            {(controlProps) =>
                isMultiline ? (
                    <Textarea {...controlProps} placeholder={placeholder} className={TEXTAREA_CLASS} {...register(name, options)} />
                ) : (
                    <div className='flex items-center gap-1'>
                        <Input {...props} {...controlProps} placeholder={placeholder} className={inputClassName} {...register(name, options)} />
                        {end}
                    </div>
                )
            }
        </TripFormField>
    )
}
