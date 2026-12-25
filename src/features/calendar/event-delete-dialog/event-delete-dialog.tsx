'use client'

import { type FC, useEffect, useEffectEvent } from 'react'
import { formatLabel } from '@sharpening/core/lib/labels'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { useLastPresent } from '@features/calendar/calendar-context/use-last-present'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { formatDateOnlyRange } from '@shared/lib/date-only'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

const { common, event: messages } = CALENDAR_MESSAGES

/** Asks before an event is deleted. For a recurring event the scope dialog asks instead. */
export const EventDeleteDialog: FC = () => {
    const { overlay, closeOverlay, removeEvent, focusGrid } = useCalendar()

    const event = overlay?.kind === 'delete' ? overlay.event : null
    const isRecurring = event?.rrule !== undefined
    const shownEvent = useLastPresent(isRecurring ? null : event)

    const askScope = useEffectEvent(() => {
        if (event === null) return
        closeOverlay()
        void removeEvent(event)
    })

    useEffect(() => {
        if (isRecurring) askScope()
    }, [isRecurring])

    if (shownEvent === null) return null

    const handleCloseAutoFocus = (closeEvent: Event) => {
        closeEvent.preventDefault()
        focusGrid()
    }

    return (
        <ConfirmDialog
            open={event !== null && !isRecurring}
            title={messages.delete}
            description={
                <span className='wrap-anywhere'>
                    {formatLabel(messages.deleteDescription, { title: shownEvent.title, date: formatDateOnlyRange(shownEvent) })}
                </span>
            }
            cancelLabel={common.cancel}
            confirmLabel={common.delete}
            onConfirm={() => removeEvent(shownEvent)}
            onOpenChange={closeOverlay}
            onCloseAutoFocus={handleCloseAutoFocus}
        />
    )
}
