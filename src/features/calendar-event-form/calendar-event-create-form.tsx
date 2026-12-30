'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { DEFAULT_EVENT_TIMES } from '@entities/hub-calendar/event-default-time.constant'
import { calendarEventFormSchema, type CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarEventFields, type CalendarEventFieldsProps } from '@features/calendar-event-form/calendar-event-fields'
import { DialogForm, type DialogFormProps } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type CalendarEventCreateFormProps = Pick<CalendarEventFieldsProps, 'groups' | 'labels'> &
    Pick<DialogFormProps, 'submitLabel' | 'cancelLabel' | 'busyLabel'> & {
        /** Day that the new event starts and ends on. */
        date: string
        defaultGroupId: string | null
        isPending: boolean
        onSubmit: (values: CalendarEventFormValues) => void
    }

/** Form of a dialog that makes an event of one whole day until something else is chosen. */
export const CalendarEventCreateForm: FC<CalendarEventCreateFormProps> = ({
    groups,
    labels,
    date,
    defaultGroupId,
    isPending,
    onSubmit,
    ...buttonLabels
}) => {
    const { control, handleSubmit } = useForm<CalendarEventFormValues>({
        resolver: zodResolver(calendarEventFormSchema),
        defaultValues: {
            title: '',
            description: '',
            location: '',
            isAllDay: true,
            startDate: date,
            endDate: date,
            ...DEFAULT_EVENT_TIMES,
            groupId: defaultGroupId,
        },
    })

    return (
        <DialogForm {...buttonLabels} canSubmit isPending={isPending} onSubmit={() => void handleSubmit((values) => onSubmit(values))()}>
            <ScrollFrame contentClassName='p-4'>
                <CalendarEventFields control={control} groups={groups} labels={labels} />
            </ScrollFrame>
        </DialogForm>
    )
}
