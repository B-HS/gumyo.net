'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { MINUTE_STEP } from '@shared/memo/lib/local-moment'
import { DateInput } from '@shared/ui/date-input'
import { FormField } from '@shared/ui/form-field'
import { TimeSelect } from '@shared/ui/time-select'

type StartFieldProps = { day: string; time: string; hint?: string; onChange: (day: string, time: string) => void }

/** The day and the time at which something happens for the first time. */
export const StartField: FC<StartFieldProps> = ({ day, time, hint, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')

    return (
        <FormField label={t('templateRepeatStart')} htmlFor={id} hint={hint}>
            <div className='flex items-center gap-2'>
                <DateInput id={id} ariaLabel={t('templateRepeatDay')} value={day} onChange={(next) => onChange(next, time)} className='flex-1' />
                <TimeSelect
                    value={time}
                    labels={{ hour: t('database.hour'), minute: t('database.minute') }}
                    minuteStep={MINUTE_STEP}
                    onChange={(next) => onChange(day, next)}
                />
            </div>
        </FormField>
    )
}
