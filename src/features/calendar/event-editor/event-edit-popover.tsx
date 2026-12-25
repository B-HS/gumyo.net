'use client'

import { type FC, useRef, useState } from 'react'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import type { CalendarEventChanges, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { EventEditForm } from '@features/calendar/event-editor/event-edit-form'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { POINTER_POPOVER_OFFSET_PX, PointerPopoverAnchor } from '@shared/calendar/ui/pointer-popover-anchor'

export const EventEditPopover: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)
    const [isPending, setIsPending] = useState(false)
    const { groups, overlay, closeOverlay, changeEvent, selectOccurrence, focusGrid } = useCalendar()

    if (overlay?.kind !== 'edit') return null

    const { event, anchor } = overlay

    const save = async (target: CalendarOccurrence, changes: CalendarEventChanges) => {
        const content = contentRef.current
        setIsPending(true)
        const isSaved = await changeEvent(target, changes)
        setIsPending(false)
        if (isSaved && content?.isConnected) closeOverlay()
    }

    const handleCloseAutoFocus = (closeEvent: Event) => {
        closeEvent.preventDefault()
        if (document.activeElement === document.body) focusGrid()
    }

    return (
        <Popover key={event.occurrenceId} open onOpenChange={(isOpen) => !isOpen && !isPending && closeOverlay()}>
            <PointerPopoverAnchor {...anchor} />
            <PopoverContent
                ref={contentRef}
                side='bottom'
                align='start'
                sideOffset={POINTER_POPOVER_OFFSET_PX}
                aria-label={CALENDAR_MESSAGES.event.edit}
                className='flex max-h-(--radix-popover-content-available-height) w-76 flex-col'
                onEscapeKeyDown={() => !isPending && selectOccurrence(null)}
                onCloseAutoFocus={handleCloseAutoFocus}>
                <EventEditForm
                    groups={groups}
                    event={event}
                    isPending={isPending}
                    onSubmit={(changes) => save(event, changes)}
                    onCancel={closeOverlay}
                />
            </PopoverContent>
        </Popover>
    )
}
