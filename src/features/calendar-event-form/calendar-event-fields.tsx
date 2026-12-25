'use client'

import { useId, type FC } from 'react'
import { Controller, useWatch, type Control } from 'react-hook-form'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarColorField } from '@features/calendar-event-form/calendar-color-field'
import { CalendarEventDateRow } from '@features/calendar-event-form/calendar-event-date-row'
import { CalendarTextField } from '@features/calendar-event-form/calendar-text-field'
import { resolveGroupColor, type EventColor } from '@shared/constants/event-color'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { FormField } from '@shared/ui/form-field'
import { SwatchSelect } from '@shared/ui/swatch-select'

export type CalendarEventFieldLabels = Record<
    | 'title'
    | 'description'
    | 'location'
    | 'allDay'
    | 'startDate'
    | 'endDate'
    | 'startTime'
    | 'endTime'
    | 'hour'
    | 'minute'
    | 'group'
    | 'noGroup'
    | 'color',
    string
> & { titlePlaceholder?: string; colors: Record<EventColor, string> }

export type CalendarEventFieldsProps = {
    control: Control<CalendarEventFormValues>
    groups: readonly { id: string; name: string; color: string }[]
    labels: CalendarEventFieldLabels
    /** Turn it off to leave out the all-day checkbox, as in the small edit popover. An all-day event stays one, without its times. */
    hasAllDayField?: boolean
}

const NO_GROUP_VALUE = 'none'
const TIME_RULES: { deps: (keyof CalendarEventFormValues)[] } = { deps: ['startTime', 'endTime'] }

/**
 * Fields of an event form. The form, its buttons and the default values stay with the caller.
 * `hour` and `minute` take a `{time}` placeholder, which is filled with `startTime` or `endTime`, so that the four select boxes get different names.
 */
export const CalendarEventFields: FC<CalendarEventFieldsProps> = ({ control, groups, labels, hasAllDayField = true }) => {
    const id = useId()
    const isAllDay = useWatch({ control, name: 'isAllDay' })

    const descriptionId = `${id}-description`
    const groupId = `${id}-group`
    const groupOptions = [
        { value: NO_GROUP_VALUE, label: labels.noGroup, swatch: { className: 'bg-transparent' } },
        ...groups.map(({ id: value, name, color }) => ({ value, label: name, swatch: { className: resolveGroupColor(color) } })),
    ]
    const getTimeLabels = (time: string) => ({ hour: formatLabel(labels.hour, { time }), minute: formatLabel(labels.minute, { time }) })

    return (
        <div data-slot='calendar-event-fields' className='@container min-w-0'>
            <div className='grid gap-3 @2xs:gap-4'>
                <Controller
                    control={control}
                    name='title'
                    render={({ field, fieldState }) => (
                        <CalendarTextField {...field} label={labels.title} placeholder={labels.titlePlaceholder} error={fieldState.error?.message} />
                    )}
                />
                <Controller
                    control={control}
                    name='description'
                    render={({ field: { value, ...field }, fieldState: { error } }) => (
                        <FormField label={labels.description} htmlFor={descriptionId} error={error?.message}>
                            <Textarea
                                {...field}
                                id={descriptionId}
                                value={value ?? ''}
                                aria-invalid={error ? true : undefined}
                                aria-describedby={error ? `${descriptionId}-error` : undefined}
                                className='field-sizing-content max-h-80 resize-none'
                            />
                        </FormField>
                    )}
                />
                <Controller
                    control={control}
                    name='location'
                    render={({ field: { value, ...field }, fieldState }) => (
                        <CalendarTextField {...field} value={value ?? ''} label={labels.location} error={fieldState.error?.message} />
                    )}
                />
                {hasAllDayField ? (
                    <Controller
                        control={control}
                        name='isAllDay'
                        rules={TIME_RULES}
                        render={({ field: { ref, value, onBlur, onChange } }) => (
                            <CheckboxField ref={ref} label={labels.allDay} checked={value} onBlur={onBlur} onCheckedChange={onChange} />
                        )}
                    />
                ) : null}
                <div className={cn('grid gap-3 @2xs:gap-4', isAllDay && 'grid-cols-2 gap-2 @2xs:grid-cols-1')}>
                    <CalendarEventDateRow
                        control={control}
                        side='start'
                        label={labels.startDate}
                        timeLabels={getTimeLabels(labels.startTime)}
                        hasTime={!isAllDay}
                    />
                    <CalendarEventDateRow
                        control={control}
                        side='end'
                        label={labels.endDate}
                        timeLabels={getTimeLabels(labels.endTime)}
                        hasTime={!isAllDay}
                    />
                </div>
                <Controller
                    control={control}
                    name='groupId'
                    render={({ field: { value, onChange }, fieldState: { error } }) => (
                        <FormField label={labels.group} htmlFor={groupId} error={error?.message}>
                            <SwatchSelect
                                id={groupId}
                                options={groupOptions}
                                value={value ?? NO_GROUP_VALUE}
                                placeholder={labels.group}
                                aria-invalid={error ? true : undefined}
                                aria-describedby={error ? `${groupId}-error` : undefined}
                                onValueChange={(nextValue) => onChange(nextValue === NO_GROUP_VALUE ? null : nextValue)}
                            />
                        </FormField>
                    )}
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
        </div>
    )
}
