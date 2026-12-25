'use client'

import type { FC } from 'react'
import { Controller, type Control } from 'react-hook-form'
import type { CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarColorField } from '@features/calendar-event-form/calendar-color-field'
import { CalendarTextField } from '@features/calendar-event-form/calendar-text-field'
import type { EventColor } from '@shared/constants/event-color'

export type CalendarGroupFieldsProps = {
    control: Control<CalendarGroupFormValues>
    labels: { name: string; color: string; colors: Record<EventColor, string> }
}

/**
 * Name and color of a calendar group. A stored color outside the nine choices shows none of them as chosen and stays as it is until one is picked.
 */
export const CalendarGroupFields: FC<CalendarGroupFieldsProps> = ({ control, labels }) => (
    <div data-slot='calendar-group-fields' className='grid min-w-0 gap-4'>
        <Controller
            control={control}
            name='name'
            render={({ field, fieldState }) => <CalendarTextField {...field} label={labels.name} error={fieldState.error?.message} />}
        />
        <Controller
            control={control}
            name='color'
            render={({ field: { value, onChange }, fieldState }) => (
                <CalendarColorField
                    label={labels.color}
                    optionLabels={labels.colors}
                    value={value}
                    error={fieldState.error?.message}
                    onChange={onChange}
                />
            )}
        />
    </div>
)
