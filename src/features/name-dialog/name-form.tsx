'use client'

import { type FC, type Ref, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { DialogForm, type DialogFormProps } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'

export type NameFormProps = Omit<DialogFormProps, 'canSubmit' | 'children' | 'onSubmit'> & {
    inputRef: Ref<HTMLInputElement>
    label: string
    initialName?: string
    placeholder?: string
    maxLength?: number
    onSubmit: (name: string) => void
}

export const NameForm: FC<NameFormProps> = ({ inputRef, label, initialName = '', placeholder, maxLength, onSubmit, ...formProps }) => {
    const [name, setName] = useState(initialName)
    const inputId = useId()

    const trimmedName = name.trim()

    return (
        <DialogForm {...formProps} canSubmit={trimmedName !== ''} onSubmit={() => onSubmit(trimmedName)}>
            <div className='min-h-0 overflow-y-auto p-4'>
                <FormField label={label} htmlFor={inputId}>
                    <Input
                        ref={inputRef}
                        id={inputId}
                        autoComplete='off'
                        value={name}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        onChange={(event) => setName(event.target.value)}
                    />
                </FormField>
            </div>
        </DialogForm>
    )
}
