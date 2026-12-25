'use client'

import { type FC, useId } from 'react'
import { Label } from '@sharpening/core/components/label'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { RECURRENCE_SCOPES, type RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'

export type RecurrenceScopeFieldProps = { label: string; value: RecurrenceScope; onChange: (scope: RecurrenceScope) => void }

const { options } = CALENDAR_MESSAGES.recurrenceScope

export const RecurrenceScopeField: FC<RecurrenceScopeFieldProps> = ({ label, value, onChange }) => {
    const id = useId()

    const handleValueChange = (nextValue: string) => {
        const scope = RECURRENCE_SCOPES.find((option) => option === nextValue)
        if (scope) onChange(scope)
    }

    return (
        <RadioGroup value={value} aria-label={label} onValueChange={handleValueChange}>
            {RECURRENCE_SCOPES.map((scope) => (
                <Label key={scope} htmlFor={`${id}-${scope}`} className='w-fit gap-2'>
                    <RadioGroupItem id={`${id}-${scope}`} value={scope} />
                    {options[scope]}
                </Label>
            ))}
        </RadioGroup>
    )
}
