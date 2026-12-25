'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { calendarEventFormSchema, type CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarEventFields, type CalendarEventFieldsProps } from '@features/calendar-event-form/calendar-event-fields'
import { EVENT_FIELD_LABEL } from '@features/gumyo/event-label/event-field-label.constant'
import { DialogForm } from '@shared/ui/dialog-form'

type EventCreateFormProps = Pick<CalendarEventFieldsProps, 'groups'> & {
    today: string
    defaultGroupId: string | null
    isPending: boolean
    onSubmit: (values: CalendarEventFormValues) => void
}

const DEFAULT_START_TIME = '09:00'
const DEFAULT_END_TIME = '10:00'

export const EventCreateForm: FC<EventCreateFormProps> = ({ groups, today, defaultGroupId, isPending, onSubmit }) => {
    const { control, handleSubmit } = useForm<CalendarEventFormValues>({
        resolver: zodResolver(calendarEventFormSchema),
        defaultValues: {
            title: '',
            description: '',
            location: '',
            isAllDay: true,
            startDate: today,
            endDate: today,
            startTime: DEFAULT_START_TIME,
            endTime: DEFAULT_END_TIME,
            groupId: defaultGroupId,
        },
    })

    return (
        <DialogForm
            submitLabel='만들기'
            cancelLabel='취소'
            busyLabel='만드는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit((values) => onSubmit(values))()}>
            <div className='min-h-0 overflow-y-auto p-4'>
                <CalendarEventFields control={control} groups={groups} labels={EVENT_FIELD_LABEL} />
            </div>
        </DialogForm>
    )
}
