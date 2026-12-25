'use client'

import { type FC, useRef } from 'react'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { EventCreateForm } from '@features/calendar/event-editor/event-create-form'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { SubmitDialog } from '@shared/ui/submit-dialog'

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
            title={CALENDAR_MESSAGES.event.create}
            initialFocusRef={initialFocusRef}
            onOpenChange={closeOverlay}
            onCloseAutoFocus={handleCloseAutoFocus}>
            {({ isPending, submit }) => (
                <EventCreateForm
                    groups={groups}
                    date={date ?? today}
                    defaultGroupId={groups.find(({ isVisible }) => isVisible)?.id ?? null}
                    isPending={isPending}
                    onSubmit={(values) => submit(createEvent(values))}
                />
            )}
        </SubmitDialog>
    )
}
