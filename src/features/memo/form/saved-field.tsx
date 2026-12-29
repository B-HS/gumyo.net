'use client'

import type { FC } from 'react'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { FormField, type FormFieldProps } from '@shared/ui/form-field'

type SavedFieldProps = Pick<FormFieldProps, 'label' | 'hint'> & {
    id: string
    value: string
    placeholder?: string
    maxLength: number
    isLong?: boolean
    onSave: (value: string) => void
}

/** A text that is saved as soon as the user goes on. */
export const SavedField: FC<SavedFieldProps> = ({ id, label, hint, value, placeholder, maxLength, isLong = false, onSave }) => {
    const shared = {
        id,
        placeholder,
        maxLength,
        'defaultValue': value,
        'aria-describedby': hint ? `${id}-hint` : undefined,
    }
    const save = (text: string) => {
        if (text.trim() !== value) onSave(text.trim())
    }

    return (
        <FormField label={label} hint={hint} htmlFor={id}>
            {isLong ? (
                <Textarea key={value} {...shared} rows={3} onBlur={({ target }) => save(target.value)} />
            ) : (
                <Input key={value} {...shared} onBlur={({ target }) => save(target.value)} />
            )}
        </FormField>
    )
}
