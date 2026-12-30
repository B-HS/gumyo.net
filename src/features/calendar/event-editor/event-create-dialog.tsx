'use client'

import { type FC, useRef } from 'react'
import { CalendarEventCreateForm } from '@features/calendar-event-form/calendar-event-create-form'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { SubmitDialog } from '@shared/ui/submit-dialog'

const { common, event: messages } = CALENDAR_MESSAGES

export const EventCreateDialog: FC = () => {
    const initialFocusRef = useRef<HTMLElement>(null)
    const { today, groups, overlay, closeOverlay, createEvent, focusGrid } = useCalendar()

    const date = overlay?.kind === 'create' ? overlay.date : null

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        focusGrid()
    }

    return (
        <SubmitDialog
            slot='event-create-dialog'
            open={date !== null}
            title={messages.create}
            initialFocusRef={initialFocusRef}
            onOpenChange={closeOverlay}
            onCloseAutoFocus={handleCloseAutoFocus}>
            {({ isPending, submit }) => (
                <CalendarEventCreateForm
                    groups={groups}
                    labels={messages.fields}
                    submitLabel={common.save}
                    cancelLabel={common.cancel}
                    date={date ?? today}
                    defaultGroupId={groups.find(({ isVisible }) => isVisible)?.id ?? null}
                    isPending={isPending}
                    onSubmit={(values) => submit(createEvent(values))}
                />
            )}
        </SubmitDialog>
    )
}
