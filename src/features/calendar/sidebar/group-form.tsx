'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { calendarGroupFormSchema, type CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarGroupFields } from '@features/calendar-group-form/calendar-group-fields'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { DialogForm } from '@shared/ui/dialog-form'

export type GroupFormProps = {
    defaultValues: CalendarGroupFormValues
    isPending: boolean
    onSubmit: (values: CalendarGroupFormValues) => void
}

const { common, group: messages } = CALENDAR_MESSAGES
const BUSY_LABEL = '저장하는 중'

export const GroupForm: FC<GroupFormProps> = ({ defaultValues, isPending, onSubmit }) => {
    const { control, handleSubmit } = useForm({ resolver: zodResolver(calendarGroupFormSchema), defaultValues })

    return (
        <DialogForm
            submitLabel={common.save}
            cancelLabel={common.cancel}
            busyLabel={BUSY_LABEL}
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit(onSubmit)()}>
            <div className='min-h-0 overflow-y-auto p-4'>
                <CalendarGroupFields control={control} labels={messages.fields} />
            </div>
        </DialogForm>
    )
}
