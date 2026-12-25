'use client'

import { type FC, useRef } from 'react'
import { useCreateEvent } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { getTodayDateOnly } from '@shared/lib/date-only'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { EventCreateForm } from '@widgets/gumyo/event-list/event-create-form.client'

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
                <EventCreateForm
                    groups={groups}
                    today={getTodayDateOnly(timezone)}
                    defaultGroupId={groups.find(({ isVisible }) => isVisible)?.id ?? null}
                    isPending={isPending}
                    onSubmit={(values) => submit(save(values))}
                />
            )}
        </SubmitDialog>
    )
}
