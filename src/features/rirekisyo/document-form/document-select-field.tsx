'use client'

import { type Ref, useId } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { FormField } from '@shared/ui/form-field'

type DocumentSelectFieldProps<Value extends string> = {
    label: string
    options: readonly { value: Value; label: string }[]
    value: Value
    triggerRef?: Ref<HTMLButtonElement>
    onChange: (value: Value) => void
}

const EMPTY_VALUE = 'none'

const toItemValue = (value: string) => (value === '' ? EMPTY_VALUE : value)

/** An option may have an empty value, which `Select` itself does not take. */
export const DocumentSelectField = <Value extends string>({ label, options, value, triggerRef, onChange }: DocumentSelectFieldProps<Value>) => {
    const id = useId()

    const handleValueChange = (itemValue: string) => {
        const option = options.find((candidate) => toItemValue(candidate.value) === itemValue)
        if (option) onChange(option.value)
    }

    return (
        <FormField label={label} htmlFor={id}>
            <Select value={toItemValue(value)} onValueChange={handleValueChange}>
                <SelectTrigger ref={triggerRef} id={id}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={toItemValue(option.value)}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </FormField>
    )
}
