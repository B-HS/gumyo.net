'use client'

import { type FC, useRef } from 'react'
import { useCreateEvent } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarEventCreateForm } from '@features/calendar-event-form/calendar-event-create-form'
import { EVENT_FIELD_LABEL } from '@features/gumyo/event-label/event-field-label.constant'
import { getTodayDateOnly } from '@shared/lib/date-only'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type EventCreateDialogProps = {
    open: boolean
    groups: readonly CalendarGroup[]
    /** Time zone of the visitor, which decides the day of a new event. */
    timezone: string
    onOpenChange: (open: boolean) => void
}

/** Makes an event. A refused one keeps the input. */
export const EventCreateDialog: FC<EventCreateDialogProps> = ({ open, groups, timezone, onOpenChange }) => {
    const initialFocusRef = useRef<HTMLElement>(null)

    const { mutateAsync: createEvent } = useCreateEvent()

    const save = async (values: CalendarEventFormValues) => {
        try {
            await createEvent(values)
            return true
        } catch {
            return false
        }
    }

    return (
        <SubmitDialog slot='event-create-dialog' open={open} title='새 일정' initialFocusRef={initialFocusRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <CalendarEventCreateForm
                    groups={groups}
                    labels={EVENT_FIELD_LABEL}
                    submitLabel='만들기'
                    cancelLabel='취소'
                    busyLabel='만드는 중'
                    date={getTodayDateOnly(timezone)}
                    defaultGroupId={groups.find(({ isVisible }) => isVisible)?.id ?? null}
                    isPending={isPending}
                    onSubmit={(values) => submit(save(values))}
                />
            )}
        </SubmitDialog>
    )
}
