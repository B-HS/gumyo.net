'use client'

import { useId, useState, type ComponentProps, type FC, type KeyboardEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'

export type RichTextPopoverFieldProps = Pick<ComponentProps<typeof Input>, 'type' | 'inputMode' | 'placeholder' | 'maxLength'> & {
    labels: { field: string; hint?: string; cancel: string; apply: string }
    initialValue: string
    getError?: (value: string) => string | undefined
    onCancel: () => void
    onApply: (value: string) => void
}

/**
 * One field with cancel and apply for a popover of the editor toolbar. It is not a `form`, so the post form around the editor is never submitted from here.
 */
export const RichTextPopoverField: FC<RichTextPopoverFieldProps> = ({ labels, initialValue, getError, onCancel, onApply, ...props }) => {
    const [value, setValue] = useState(initialValue)
    const [isChecked, setIsChecked] = useState(false)
    const fieldId = useId()

    const trimmedValue = value.trim()
    const currentError = getError?.(trimmedValue)
    const error = isChecked ? currentError : undefined
    const describedBy = joinIds(Boolean(labels.hint) && `${fieldId}-hint`, Boolean(error) && `${fieldId}-error`)

    const handleApply = () => {
        if (currentError === undefined) onApply(trimmedValue)
        else setIsChecked(true)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (!isConfirmEnter(event)) return

        event.preventDefault()
        handleApply()
    }

    return (
        <>
            <FormField label={labels.field} htmlFor={fieldId} hint={labels.hint} error={error} className='p-3'>
                <Input
                    {...props}
                    id={fieldId}
                    autoComplete='off'
                    value={value}
                    aria-invalid={error !== undefined}
                    aria-describedby={describedBy}
                    onChange={(event) => setValue(event.target.value)}
                    onKeyDown={handleKeyDown}
                />
            </FormField>
            <div className='flex justify-end gap-2 border-t border-border bg-muted/35 p-3'>
                <Button type='button' variant='ghost' size='sm' onClick={onCancel}>
                    {labels.cancel}
                </Button>
                <Button type='button' size='sm' onClick={handleApply}>
                    {labels.apply}
                </Button>
            </div>
        </>
    )
}
