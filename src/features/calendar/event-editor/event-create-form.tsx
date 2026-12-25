'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { calendarEventFormSchema, type CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarEventFields, type CalendarEventFieldsProps } from '@features/calendar-event-form/calendar-event-fields'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { DialogForm } from '@shared/ui/dialog-form'

export type EventCreateFormProps = Pick<CalendarEventFieldsProps, 'groups'> & {
    date: string
    defaultGroupId: string | null
    isPending: boolean
    onSubmit: (values: CalendarEventFormValues) => void
}

const { common, event: messages } = CALENDAR_MESSAGES
const DEFAULT_START_TIME = '09:00'
const DEFAULT_END_TIME = '10:00'

export const EventCreateForm: FC<EventCreateFormProps> = ({ groups, date, defaultGroupId, isPending, onSubmit }) => {
    const { control, handleSubmit } = useForm<CalendarEventFormValues>({
        resolver: zodResolver(calendarEventFormSchema),
        defaultValues: {
            title: '',
            description: '',
            location: '',
            isAllDay: true,
            startDate: date,
            endDate: date,
            startTime: DEFAULT_START_TIME,
            endTime: DEFAULT_END_TIME,
            groupId: defaultGroupId,
        },
    })

    return (
        <DialogForm
            canSubmit
            submitLabel={common.save}
            cancelLabel={common.cancel}
            isPending={isPending}
            onSubmit={handleSubmit((values) => onSubmit(values))}>
            <div className='min-h-0 overflow-y-auto p-4'>
                <CalendarEventFields control={control} groups={groups} labels={messages.fields} />
            </div>
        </DialogForm>
    )
}
