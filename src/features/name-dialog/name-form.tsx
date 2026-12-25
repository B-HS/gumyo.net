'use client'

import { type ChangeEvent, type FC, type Ref, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { DialogForm, type DialogFormProps } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'

export type NameFormProps = Omit<DialogFormProps, 'canSubmit' | 'children' | 'onSubmit'> & {
    inputRef: Ref<HTMLInputElement>
    label: string
    initialName?: string
    placeholder?: string
    maxLength?: number
    error?: string
    isEmptyAllowed?: boolean
    onSubmit: (name: string) => void
    onNameChange?: () => void
}

export const NameForm: FC<NameFormProps> = ({
    inputRef,
    label,
    initialName = '',
    placeholder,
    maxLength,
    error,
    isEmptyAllowed = false,
    onSubmit,
    onNameChange,
    ...formProps
}) => {
    const [name, setName] = useState(initialName)
    const inputId = useId()

    const trimmedName = name.trim()

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        setName(event.target.value)
        onNameChange?.()
    }

    return (
        <DialogForm {...formProps} canSubmit={isEmptyAllowed || trimmedName !== ''} onSubmit={() => onSubmit(trimmedName)}>
            <div className='min-h-0 overflow-y-auto p-4'>
                <FormField label={label} htmlFor={inputId} error={error}>
                    <Input
                        ref={inputRef}
                        id={inputId}
                        autoComplete='off'
                        value={name}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${inputId}-error` : undefined}
                        onChange={handleChange}
                    />
                </FormField>
            </div>
        </DialogForm>
    )
}
