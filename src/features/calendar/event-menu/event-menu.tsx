'use client'

import { Check } from 'lucide-react'
import { type FC, type MouseEvent, type ReactElement, useId, useRef } from 'react'
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuSeparator,
    ContextMenuTrigger,
} from '@sharpening/core/components/context-menu'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { getElementAnchor } from '@features/calendar/calendar-context/occurrence-anchor'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import type { PointerAnchor } from '@shared/calendar/ui/pointer-popover-anchor'
import { resolveGroupColor } from '@shared/constants/event-color'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

/** `children` is one DOM element that takes a ref and `onContextMenu`. */
export type EventMenuProps = { event: CalendarOccurrence; children: ReactElement }

const { event: text } = CALENDAR_MESSAGES

export const EventMenu: FC<EventMenuProps> = ({ event, children }) => {
    const anchorRef = useRef<PointerAnchor>({ x: 0, y: 0 })
    const openerRef = useRef<HTMLElement | null>(null)
    const closeActionRef = useRef<'edit' | 'delete' | null>(null)
    const groupLabelId = useId()
    const { groups, changeEvent, selectOccurrence, openOverlay, focusGrid } = useCalendar()

    const groupItems = [
        { id: null, name: text.fields.noGroup, colorClass: 'bg-transparent' },
        ...groups.map(({ id, name, color }) => ({ id, name, colorClass: resolveGroupColor(color) })),
    ]

    const handleTriggerPointer = ({ clientX, clientY, currentTarget }: MouseEvent<HTMLElement>) => {
        const hasPoint = clientX !== 0 || clientY !== 0
        anchorRef.current = hasPoint ? { x: clientX, y: clientY } : getElementAnchor(currentTarget)
        openerRef.current = currentTarget.querySelector<HTMLElement>(':focus-visible')
    }

    const handleCloseAutoFocus = (focusEvent: Event) => {
        focusEvent.preventDefault()
        const closeAction = closeActionRef.current
        closeActionRef.current = null
        if (closeAction === 'edit') return
        if (closeAction === null && openerRef.current?.isConnected) {
            openerRef.current.focus({ preventScroll: true })
            return
        }
        focusGrid()
        if (closeAction === 'delete') openOverlay({ kind: 'delete', event })
    }

    const handleGroupSelect = (groupId: string | null) => {
        if (groupId !== event.groupId) void changeEvent(event, { groupId })
    }

    const handleEditSelect = () => {
        closeActionRef.current = 'edit'
        openOverlay({ kind: 'edit', event, anchor: anchorRef.current })
    }

    const handleDeleteSelect = () => {
        closeActionRef.current = 'delete'
    }

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild onContextMenu={handleTriggerPointer} onPointerDown={handleTriggerPointer}>
                {children}
            </ContextMenuTrigger>
            <ContextMenuContent
                aria-label={text.menu}
                className='flex max-h-(--radix-context-menu-content-available-height) w-56 flex-col p-0'
                onCloseAutoFocus={handleCloseAutoFocus}
                onEscapeKeyDown={() => selectOccurrence(null)}>
                <ScrollFrame contentClassName='p-1'>
                    <div role='group' aria-labelledby={groupLabelId}>
                        <ContextMenuLabel id={groupLabelId}>{text.moveToGroup}</ContextMenuLabel>
                        {groupItems.map(({ id, name, colorClass }) => (
                            <ContextMenuItem
                                key={id ?? ''}
                                role='menuitemradio'
                                aria-checked={id === event.groupId}
                                onSelect={() => handleGroupSelect(id)}>
                                <ColorSwatch size={8} className={colorClass} />
                                <span className='min-w-0 truncate leading-normal'>{name}</span>
                                {id === event.groupId ? <Check aria-hidden='true' className='ms-auto' /> : null}
                            </ContextMenuItem>
                        ))}
                    </div>
                    <ContextMenuSeparator />
                    <ContextMenuItem onSelect={handleEditSelect}>{text.edit}</ContextMenuItem>
                    <ContextMenuItem className={DESTRUCTIVE_MENU_ITEM_CLASS} onSelect={handleDeleteSelect}>
                        {text.delete}
                    </ContextMenuItem>
                </ScrollFrame>
            </ContextMenuContent>
        </ContextMenu>
    )
}
