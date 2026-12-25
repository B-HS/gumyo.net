'use client'

import { type ReactNode, useId } from 'react'
import { type Control, type FieldPathByValue, type FieldValues, useController } from 'react-hook-form'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { DateInput, type DateInputProps } from '@shared/ui/date-input'

export type TripDateFieldProps<TInput extends FieldValues, TValues> = Pick<DateInputProps, 'defaultMonth' | 'isDateDisabled' | 'disabled'> & {
    control: Control<TInput, unknown, TValues>
    name: FieldPathByValue<TInput, string | null | undefined>
    label: string
    hint?: ReactNode
    className?: string
    /** Name of the clear button. With it the date can be emptied, which sets `null`. */
    clearLabel?: string
}

export const TripDateField = <TInput extends FieldValues, TValues>({
    control,
    name,
    label,
    hint,
    className,
    clearLabel,
    ...props
}: TripDateFieldProps<TInput, TValues>) => {
    const id = useId()
    const { field, fieldState } = useController({ control, name })
    const value: unknown = field.value

    return (
        <TripFormField htmlFor={id} label={label} hint={hint} error={fieldState.error?.message} className={className}>
            {(controlProps) => (
                <DateInput
                    {...props}
                    {...controlProps}
                    ref={field.ref}
                    ariaLabel={label}
                    value={typeof value === 'string' ? value : null}
                    clearLabel={clearLabel}
                    onChange={field.onChange}
                    onClear={clearLabel === undefined ? undefined : () => field.onChange(null)}
                />
            )}
        </TripFormField>
    )
}
