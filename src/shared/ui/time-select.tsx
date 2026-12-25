'use client'

import type { FC } from 'react'
import { OptionSelect } from '@shared/ui/option-select'

export type TimeSelectProps = {
    'value': string
    'labels': { hour: string; minute: string }
    'minuteStep'?: number
    'isDisabled'?: boolean
    'aria-invalid'?: boolean
    'aria-describedby'?: string
    'onChange': (value: string) => void
}

const HOURS_PER_DAY = 24
const MINUTES_PER_HOUR = 60
const TIME_PART_LENGTH = 2
const FIRST_TIME_PART = '00'
const PART_CLASS_NAME = 'w-16 shrink-0 [&>select]:font-mono [&>select]:tabular-nums'

const listTimeParts = (limit: number, step: number, current: string) => {
    const parts = Array.from({ length: Math.ceil(limit / step) }, (_, index) => String(index * step).padStart(TIME_PART_LENGTH, '0'))
    const shownParts = current === '' || parts.includes(current) ? parts : [...parts, current].toSorted()

    return shownParts.map((part) => ({ value: part, label: part }))
}

export const TimeSelect: FC<TimeSelectProps> = ({
    value,
    labels,
    minuteStep = 1,
    isDisabled = false,
    'aria-invalid': isInvalid,
    'aria-describedby': describedBy,
    onChange,
}) => {
    const [hour = '', minute = ''] = value.split(':')
    const sharedProps = { 'disabled': isDisabled, 'aria-invalid': isInvalid, 'aria-describedby': describedBy, 'className': PART_CLASS_NAME }

    return (
        <div data-slot='time-select' className='flex shrink-0 items-center gap-1.5'>
            <OptionSelect
                {...sharedProps}
                aria-label={labels.hour}
                options={listTimeParts(HOURS_PER_DAY, 1, hour)}
                value={hour}
                onValueChange={(nextHour) => onChange(`${nextHour}:${minute || FIRST_TIME_PART}`)}
            />
            <span aria-hidden='true' className='font-mono text-xs text-muted-foreground'>
                :
            </span>
            <OptionSelect
                {...sharedProps}
                aria-label={labels.minute}
                options={listTimeParts(MINUTES_PER_HOUR, minuteStep, minute)}
                value={minute}
                onValueChange={(nextMinute) => onChange(`${hour || FIRST_TIME_PART}:${nextMinute}`)}
            />
        </div>
    )
}
