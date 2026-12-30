import type { FC } from 'react'
import { Input } from '@sharpening/core/components/input'
import { FormField } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'

type AiLimitNumberFieldProps = {
    id: string
    label: string
    value: string
    onValueChange: (value: string) => void
    description: string
    error?: string
    placeholder?: string
}

export const AiLimitNumberField: FC<AiLimitNumberFieldProps> = ({ id, label, value, onValueChange, description, error, placeholder }) => (
    <FormField label={label} htmlFor={id} hint={description} error={error}>
        <Input
            {...getFormControlProps({ id, error, hasHint: true })}
            inputMode='numeric'
            autoComplete='off'
            value={value}
            placeholder={placeholder}
            onChange={({ target }) => onValueChange(target.value)}
        />
    </FormField>
)
