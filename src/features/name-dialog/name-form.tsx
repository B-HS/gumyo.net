'use client'

import { type ChangeEvent, type FC, type Ref, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { DialogForm, type DialogFormProps } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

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
            <ScrollFrame contentClassName='p-4'>
                <FormField label={label} htmlFor={inputId} error={error}>
                    <Input
                        ref={inputRef}
                        {...getFormControlProps({ id: inputId, error })}
                        autoComplete='off'
                        value={name}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        onChange={handleChange}
                    />
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}
