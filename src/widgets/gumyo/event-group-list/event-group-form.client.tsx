'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { calendarGroupFormSchema, type CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarGroupFields } from '@features/calendar-group-form/calendar-group-fields'
import { EVENT_COLOR_LABEL } from '@shared/constants/event-color'
import { DialogForm } from '@shared/ui/dialog-form'

type EventGroupFormProps = {
    defaultValues: CalendarGroupFormValues
    submitLabel: string
    isPending: boolean
    onSubmit: (values: CalendarGroupFormValues) => void
}

const FIELD_LABELS = { name: '이름', color: '색', colors: EVENT_COLOR_LABEL }

export const EventGroupForm: FC<EventGroupFormProps> = ({ defaultValues, submitLabel, isPending, onSubmit }) => {
    const { control, handleSubmit } = useForm({ resolver: zodResolver(calendarGroupFormSchema), defaultValues })

    return (
        <DialogForm
            submitLabel={submitLabel}
            cancelLabel='취소'
            busyLabel='저장하는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit(onSubmit)()}>
            <div className='min-h-0 overflow-y-auto p-4'>
                <CalendarGroupFields control={control} labels={FIELD_LABELS} />
            </div>
        </DialogForm>
    )
}
