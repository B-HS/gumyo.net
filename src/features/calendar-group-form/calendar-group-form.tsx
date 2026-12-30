'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { calendarGroupFormSchema, type CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarGroupFields, type CalendarGroupFieldsProps } from '@features/calendar-group-form/calendar-group-fields'
import { DialogForm, type DialogFormProps } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type CalendarGroupFormProps = Pick<CalendarGroupFieldsProps, 'labels'> &
    Pick<DialogFormProps, 'submitLabel' | 'cancelLabel' | 'busyLabel'> & {
        defaultValues: CalendarGroupFormValues
        isPending: boolean
        onSubmit: (values: CalendarGroupFormValues) => void
    }

/** Form of a dialog that makes or changes a calendar group. */
export const CalendarGroupForm: FC<CalendarGroupFormProps> = ({ labels, defaultValues, isPending, onSubmit, ...buttonLabels }) => {
    const { control, handleSubmit } = useForm({ resolver: zodResolver(calendarGroupFormSchema), defaultValues })

    return (
        <DialogForm {...buttonLabels} canSubmit isPending={isPending} onSubmit={() => void handleSubmit(onSubmit)()}>
            <ScrollFrame contentClassName='p-4'>
                <CalendarGroupFields control={control} labels={labels} />
            </ScrollFrame>
        </DialogForm>
    )
}
