'use client'

import { useId, type FC } from 'react'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type PostOptionFieldProps = {
    label: string
    items: readonly { value: string | null; label: string }[]
    value: string | null
    isDisabled: boolean
    onChange: (value: string | null) => void
}

const EMPTY_VALUE = 'none'
const SEGMENT_MAX_COUNT = 2

/**
 * Extra choice of a post. Two fixed values sit side by side, and a longer list or one that may stay empty becomes a select.
 */
export const PostOptionField: FC<PostOptionFieldProps> = ({ label, items, value, isDisabled, onChange }) => {
    const fieldId = useId()

    const options = items.map((item) => ({ value: item.value ?? EMPTY_VALUE, label: item.label }))
    const hasEmptyOption = items.some((item) => item.value === null)
    const selectedValue = value ?? (hasEmptyOption ? EMPTY_VALUE : '')

    const handleChange = (nextValue: string) => onChange(hasEmptyOption && nextValue === EMPTY_VALUE ? null : nextValue)

    if (hasEmptyOption || items.length > SEGMENT_MAX_COUNT) {
        return (
            <FormField label={label} htmlFor={fieldId} className='gap-2 *:first:h-4'>
                <OptionSelect
                    id={fieldId}
                    options={options}
                    value={selectedValue}
                    defaultOption={hasEmptyOption ? EMPTY_VALUE : undefined}
                    disabled={isDisabled}
                    className='[&>select]:h-9'
                    onValueChange={handleChange}
                />
            </FormField>
        )
    }

    return (
        <Field className='min-w-0 gap-2'>
            <FieldLabel id={fieldId} asChild className='h-4 leading-4'>
                <span>{label}</span>
            </FieldLabel>
            <SegmentedControl
                aria-labelledby={fieldId}
                options={options}
                value={selectedValue}
                disabled={isDisabled}
                className='h-9 w-fit max-w-full'
                itemClassName='min-w-20'
                onChange={handleChange}
            />
        </Field>
    )
}
