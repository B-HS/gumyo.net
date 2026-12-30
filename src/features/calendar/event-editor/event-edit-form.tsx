'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type SubmitEvent, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { DialogFooter } from '@sharpening/core/components/dialog'
import {
    type CalendarEventChanges,
    type CalendarOccurrence,
    toCalendarEventChanges,
    toCalendarEventFormValues,
} from '@entities/hub-calendar/hub-calendar.type'
import { type CalendarEventFormValues, createCalendarEventFormSchema } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarEventFields, type CalendarEventFieldsProps } from '@features/calendar-event-form/calendar-event-fields'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { BusyButton } from '@shared/ui/busy-button'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type EventEditFormProps = Pick<CalendarEventFieldsProps, 'groups'> & {
    event: CalendarOccurrence
    isPending: boolean
    onSubmit: (changes: CalendarEventChanges) => void
    onCancel: () => void
}

const { common, event: messages } = CALENDAR_MESSAGES

export const EventEditForm: FC<EventEditFormProps> = ({ groups, event, isPending, onSubmit, onCancel }) => {
    const [openedWith] = useState<CalendarEventFormValues>(() => toCalendarEventFormValues(event))
    const { control, handleSubmit } = useForm<CalendarEventFormValues>({
        resolver: zodResolver(createCalendarEventFormSchema(openedWith)),
        defaultValues: openedWith,
    })

    const save = handleSubmit((values) => onSubmit(toCalendarEventChanges(openedWith, values)))

    const handleSubmitEvent = (submitEvent: SubmitEvent<HTMLFormElement>) => {
        submitEvent.preventDefault()
        if (!isPending) void save()
    }

    return (
        <form noValidate onSubmit={handleSubmitEvent} onKeyDown={preventComposingEnter} className='flex min-h-0 flex-col'>
            <ScrollFrame contentClassName='p-3'>
                <CalendarEventFields control={control} groups={groups} labels={messages.fields} />
            </ScrollFrame>
            <DialogFooter className='shrink-0'>
                <Button type='button' variant='ghost' size='sm' disabled={isPending} onClick={onCancel}>
                    {common.cancel}
                </Button>
                <BusyButton type='submit' isBusy={isPending}>
                    {common.save}
                </BusyButton>
            </DialogFooter>
        </form>
    )
}
