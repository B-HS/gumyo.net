'use client'

import { type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DialogFooter } from '@sharpening/core/components/dialog'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import { formatRecurrence } from '@entities/hub-calendar/recurrence-text'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import type { CalendarOverlay } from '@features/calendar/calendar-context/calendar-overlay.type'
import { formatEventPeriod } from '@features/calendar/event-detail/event-period-text'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { POINTER_POPOVER_OFFSET_PX, PointerPopoverAnchor } from '@shared/calendar/ui/pointer-popover-anchor'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const { common, event: text } = CALENDAR_MESSAGES

export const EventDetailPopover: FC = () => {
    const openerRef = useRef<Element | null>(null)
    const nextOverlayRef = useRef<CalendarOverlay | null>(null)
    const { overlay, groups, openOverlay, closeOverlay, selectOccurrence, focusGrid } = useCalendar()

    if (overlay?.kind !== 'detail') return null

    const { event, anchor, shouldTakeFocus } = overlay
    const group = groups.find(({ id }) => id === event.groupId)
    const period = formatEventPeriod(event)
    const recurrence = formatRecurrence(event)

    const handleOpenAutoFocus = (focusEvent: Event) => {
        openerRef.current = document.activeElement
        if (!shouldTakeFocus) focusEvent.preventDefault()
    }

    const handleCloseAutoFocus = (focusEvent: Event) => {
        focusEvent.preventDefault()
        const nextOverlay = nextOverlayRef.current
        nextOverlayRef.current = null
        if (nextOverlay?.kind === 'edit') return
        if (nextOverlay) {
            focusGrid()
            openOverlay(nextOverlay)
            return
        }
        if (document.activeElement !== document.body) return

        const opener = openerRef.current
        if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
        else focusGrid()
    }

    const handleEdit = () => {
        const nextOverlay: CalendarOverlay = { kind: 'edit', event, anchor }
        nextOverlayRef.current = nextOverlay
        openOverlay(nextOverlay)
    }

    const handleDelete = () => {
        nextOverlayRef.current = { kind: 'delete', event }
        closeOverlay()
    }

    return (
        <Popover open onOpenChange={(isOpen) => !isOpen && closeOverlay()}>
            <PointerPopoverAnchor x={anchor.x} y={anchor.y} />
            <PopoverContent
                side='bottom'
                align='start'
                sideOffset={POINTER_POPOVER_OFFSET_PX}
                aria-label={event.title}
                className='flex max-h-(--radix-popover-content-available-height) w-64 flex-col'
                onOpenAutoFocus={handleOpenAutoFocus}
                onCloseAutoFocus={handleCloseAutoFocus}
                onEscapeKeyDown={() => selectOccurrence(null)}>
                <div className='flex shrink-0 items-start gap-2 border-b border-border p-3'>
                    <ColorSwatch className={`mt-1 ${getEventColor(event, groups)}`} />
                    <p className='min-w-0 text-sm font-semibold wrap-anywhere'>{event.title}</p>
                </div>
                <ScrollFrame contentClassName='flex flex-col gap-1 p-3 text-xs wrap-anywhere text-muted-foreground'>
                    <p>{period.dates}</p>
                    {period.time ? <p>{period.time}</p> : null}
                    {recurrence ? (
                        <p>
                            {text.recurrence}: {recurrence}
                        </p>
                    ) : null}
                    {group ? <p>{group.name}</p> : null}
                    {event.location ? <p>{event.location}</p> : null}
                    {event.description ? <p className='whitespace-pre-wrap'>{event.description}</p> : null}
                    {event.status ? <p>{text.status[event.status]}</p> : null}
                </ScrollFrame>
                <DialogFooter className='shrink-0 flex-row justify-end'>
                    <Button type='button' variant='outline' size='sm' onClick={handleEdit}>
                        {common.edit}
                    </Button>
                    <Button type='button' variant='destructive' size='sm' onClick={handleDelete}>
                        {common.delete}
                    </Button>
                </DialogFooter>
            </PopoverContent>
        </Popover>
    )
}
