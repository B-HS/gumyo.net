import type { FC } from 'react'
import { Input } from '@sharpening/core/components/input'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'

export type AiLimitNumberFieldProps = {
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
            id={id}
            inputMode='numeric'
            autoComplete='off'
            value={value}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={joinIds(`${id}-hint`, Boolean(error) && `${id}-error`)}
            onChange={({ target }) => onValueChange(target.value)}
        />
    </FormField>
)
