'use client'

import type { ComponentProps, FC, ReactNode } from 'react'
import { type FieldPath, type FieldValues, type RegisterOptions, useFormContext, useFormState } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { TripFormField } from '@features/trip/form-field/trip-form-field'

export type TripTextFieldProps<Values extends FieldValues> = Pick<
    ComponentProps<typeof Input>,
    'type' | 'inputMode' | 'min' | 'max' | 'placeholder'
> & {
    name: FieldPath<Values>
    label: string
    hint?: string
    options?: Pick<RegisterOptions<Values>, 'setValueAs' | 'deps'> | { valueAsNumber: true }
    isMultiline?: boolean
    /** Stands behind the input. Pass `null` while there is nothing to show, so that the input keeps its place and its focus. */
    end?: ReactNode
    className?: string
    inputClassName?: string
}

const TEXTAREA_CLASS = 'field-sizing-content max-h-80 resize-none'

/**
 * Makes the text field of one form. It reads the form from `TripForm`, shows its own error, and is named after its place in the values.
 * @param idPrefix - keeps the ids apart when several forms are on one screen
 */
export const createTripTextField = <Values extends FieldValues>(idPrefix: string) => {
    const TripTextField: FC<TripTextFieldProps<Values>> = ({
        name,
        label,
        hint,
        options,
        isMultiline = false,
        end,
        className,
        inputClassName,
        placeholder,
        ...props
    }) => {
        'use no memo'

        const { control, register, getFieldState } = useFormContext<Values>()
        const formState = useFormState({ control, name })

        return (
            <TripFormField
                htmlFor={`${idPrefix}-${name.replaceAll('.', '-')}`}
                label={label}
                hint={hint}
                error={getFieldState(name, formState).error?.message}
                className={className}>
                {(controlProps) => {
                    if (isMultiline)
                        return (
                            <Textarea
                                {...controlProps}
                                placeholder={placeholder}
                                className={inputClassName ?? TEXTAREA_CLASS}
                                {...register(name, options)}
                            />
                        )

                    const input = (
                        <Input {...props} {...controlProps} placeholder={placeholder} className={inputClassName} {...register(name, options)} />
                    )
                    if (end === undefined) return input

                    return (
                        <div className='flex items-center gap-1'>
                            {input}
                            {end}
                        </div>
                    )
                }}
            </TripFormField>
        )
    }

    return TripTextField
}
