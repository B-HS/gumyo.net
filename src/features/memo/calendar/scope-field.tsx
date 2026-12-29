'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Label } from '@sharpening/core/components/label'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { RECURRENCE_SCOPES, type RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'

type ScopeFieldProps = { value: RecurrenceScope; onChange: (scope: RecurrenceScope) => void }

/** Asks how much of an event that repeats a change is for. */
export const ScopeField: FC<ScopeFieldProps> = ({ value, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')

    const handleChange = (next: string) => {
        const scope = RECURRENCE_SCOPES.find((other) => other === next)
        if (scope !== undefined) onChange(scope)
    }

    return (
        <div className='flex flex-col gap-2'>
            <p id={`${id}-title`} className='text-xs leading-4 font-medium'>
                {t('event.scopeTitle')}
            </p>
            <RadioGroup value={value} aria-labelledby={`${id}-title`} onValueChange={handleChange} className='flex flex-col gap-2'>
                {RECURRENCE_SCOPES.map((scope) => (
                    <Label key={scope} htmlFor={`${id}-${scope}`} className='w-fit gap-2 font-normal'>
                        <RadioGroupItem id={`${id}-${scope}`} value={scope} />
                        {t(`event.scope.${scope}`)}
                    </Label>
                ))}
            </RadioGroup>
        </div>
    )
}
