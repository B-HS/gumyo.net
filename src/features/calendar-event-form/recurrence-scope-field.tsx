'use client'

import { type FC, useId } from 'react'
import { Label } from '@sharpening/core/components/label'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { cn } from '@sharpening/core/lib/cn'
import { RECURRENCE_SCOPES, type RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'

type RecurrenceScopeFieldProps = {
    label: string
    /** Shows the label over the choices. Without it only a screen reader has the label. */
    isLabelShown?: boolean
    options: Readonly<Record<RecurrenceScope, string>>
    value: RecurrenceScope
    onChange: (scope: RecurrenceScope) => void
}

/** Asks how much of an event that repeats a change is for. */
export const RecurrenceScopeField: FC<RecurrenceScopeFieldProps> = ({ label, isLabelShown = false, options, value, onChange }) => {
    const id = useId()

    const handleValueChange = (nextValue: string) => {
        const scope = RECURRENCE_SCOPES.find((option) => option === nextValue)
        if (scope !== undefined) onChange(scope)
    }

    return (
        <div className='flex flex-col gap-2'>
            {isLabelShown ? (
                <p aria-hidden='true' className='text-xs leading-4 font-medium'>
                    {label}
                </p>
            ) : null}
            <RadioGroup value={value} aria-label={label} onValueChange={handleValueChange}>
                {RECURRENCE_SCOPES.map((scope) => (
                    <Label key={scope} htmlFor={`${id}-${scope}`} className={cn('w-fit gap-2', isLabelShown && 'font-normal')}>
                        <RadioGroupItem id={`${id}-${scope}`} value={scope} />
                        {options[scope]}
                    </Label>
                ))}
            </RadioGroup>
        </div>
    )
}
