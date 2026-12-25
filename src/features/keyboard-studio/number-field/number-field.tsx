'use client'

import { type FC, type FocusEvent, type KeyboardEvent, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { InputGroup, InputGroupAddon } from '@sharpening/core/components/input-group'
import { formatNumeric, parseNumericInput } from '@shared/keyboard-studio/lib/kle-field'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { clamp } from '@shared/lib/math'
import { FormField } from '@shared/ui/form-field'

export type NumberFieldProps = {
    label: string
    value: number | null
    step: number
    min?: number
    max?: number
    unit?: string
    fractionDigits?: number
    placeholder?: string
    disabled?: boolean
    className?: string
    onCommit: (value: number) => void
    onClear?: () => void
}

const formatValue = (value: number | null, fractionDigits?: number) => {
    if (value === null) return ''
    return fractionDigits === undefined ? formatNumeric(value) : value.toFixed(fractionDigits)
}

/**
 * Number input that commits on blur and on Enter. A wrong number goes back to `value`, and so does an empty input without `onClear`.
 */
export const NumberField: FC<NumberFieldProps> = ({
    label,
    value,
    step,
    min,
    max,
    unit,
    fractionDigits,
    placeholder,
    disabled,
    className,
    onCommit,
    onClear,
}) => {
    const fieldId = useId()
    const [draft, setDraft] = useState<{ text: string; baseValue: number | null } | null>(null)

    const valueText = formatValue(value, fractionDigits)
    const draftText = draft?.baseValue === value ? draft.text : null

    const commitText = (text: string) => {
        if (text.trim() === '') {
            if (value !== null) onClear?.()
            return
        }

        const parsed = parseNumericInput(text)
        if (parsed === null) return

        const nextValue = clamp(parsed, min, max)
        if (nextValue !== value) onCommit(nextValue)
    }

    const handleBlur = ({ currentTarget }: FocusEvent<HTMLInputElement>) => {
        setDraft(null)
        if (currentTarget.validity.badInput) {
            currentTarget.value = valueText
            return
        }
        if (draftText !== null && draftText !== valueText) commitText(draftText)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (isConfirmEnter(event)) event.currentTarget.blur()
    }

    const input = (
        <Input
            id={fieldId}
            type='number'
            inputMode='decimal'
            min={min}
            max={max}
            step={step}
            value={draftText ?? valueText}
            placeholder={placeholder}
            disabled={disabled}
            onChange={(event) => setDraft({ text: event.target.value, baseValue: value })}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className='font-mono tabular-nums'
        />
    )

    return (
        <FormField label={label} htmlFor={fieldId} className={className}>
            {unit ? (
                <InputGroup>
                    {input}
                    <InputGroupAddon>{unit}</InputGroupAddon>
                </InputGroup>
            ) : (
                input
            )}
        </FormField>
    )
}
