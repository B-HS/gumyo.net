'use client'

import { useId, useImperativeHandle, useRef, type FC } from 'react'
import { useController, type Control } from 'react-hook-form'
import type { CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { DateInput } from '@shared/ui/date-input'
import { FormField } from '@shared/ui/form-field'
import { TimeSelect, type TimeSelectProps } from '@shared/ui/time-select'

export type CalendarEventDateRowProps = {
    control: Control<CalendarEventFormValues>
    side: 'start' | 'end'
    label: string
    timeLabels: TimeSelectProps['labels']
    hasTime: boolean
}

const FIELD_NAMES = {
    start: { date: 'startDate', time: 'startTime' },
    end: { date: 'endDate', time: 'endTime' },
} as const
const PERIOD_RULES: { deps: (keyof CalendarEventFormValues)[] } = { deps: ['startDate', 'endDate', 'startTime', 'endTime'] }

/**
 * Date and time of one side of the period on one line, with one error below. A change checks the other side again, since the order of the two is one rule.
 */
export const CalendarEventDateRow: FC<CalendarEventDateRowProps> = ({ control, side, label, timeLabels, hasTime }) => {
    const rowRef = useRef<HTMLDivElement>(null)
    const id = useId()
    const date = useController({ control, name: FIELD_NAMES[side].date, rules: PERIOD_RULES })
    const time = useController({ control, name: FIELD_NAMES[side].time, rules: PERIOD_RULES })

    const dateError = date.fieldState.error?.message
    const timeError = hasTime ? time.fieldState.error?.message : undefined
    const isTimeErrorShown = timeError !== undefined && dateError === undefined

    useImperativeHandle(date.field.ref, () => ({ focus: () => rowRef.current?.querySelector('button')?.focus() }))
    useImperativeHandle(time.field.ref, () => ({ focus: () => rowRef.current?.querySelector('select')?.focus() }))

    return (
        <FormField label={label} htmlFor={id} error={dateError ?? timeError}>
            <div ref={rowRef} className='flex min-w-0 flex-wrap items-center gap-1.5'>
                <DateInput
                    id={id}
                    ariaLabel={label}
                    value={date.field.value}
                    aria-invalid={dateError ? true : undefined}
                    aria-describedby={dateError ? `${id}-error` : undefined}
                    onChange={date.field.onChange}
                    className='min-w-0 flex-1 basis-34 md:basis-29'
                />
                {hasTime ? (
                    <TimeSelect
                        value={time.field.value ?? ''}
                        labels={timeLabels}
                        aria-invalid={timeError ? true : undefined}
                        aria-describedby={isTimeErrorShown ? `${id}-error` : undefined}
                        onChange={time.field.onChange}
                    />
                ) : null}
            </div>
        </FormField>
    )
}
