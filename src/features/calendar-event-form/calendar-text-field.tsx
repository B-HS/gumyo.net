'use client'

import { useId, type ComponentProps, type FC } from 'react'
import { Input } from '@sharpening/core/components/input'
import { FormField } from '@shared/ui/form-field'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

export type CalendarTextFieldProps = Omit<ComponentProps<typeof Input>, 'id' | 'aria-invalid' | 'aria-describedby' | 'onKeyDown'> & {
    label: string
    error?: string
}

/**
 * Labelled one-line input. The Enter that ends a Hangul or kana composition does not submit the form around it.
 */
export const CalendarTextField: FC<CalendarTextFieldProps> = ({ label, error, ...props }) => {
    const id = useId()

    return (
        <FormField label={label} htmlFor={id} error={error}>
            <Input
                {...props}
                id={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onKeyDown={preventComposingEnter}
            />
        </FormField>
    )
}
