'use client'

import { type FC, type KeyboardEvent, useRef } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import { Label } from '@sharpening/core/components/label'
import { cn } from '@sharpening/core/lib/cn'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { resolveGroupColor } from '@shared/constants/event-color'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'

export type GroupRowProps = {
    group: CalendarGroup
    onToggle: () => void
    onEdit: () => void
    onDelete: () => void
}

const { group: messages } = CALENDAR_MESSAGES

export const GroupRow: FC<GroupRowProps> = ({ group: { id, name, color, isVisible }, onToggle, onEdit, onDelete }) => {
    const checkboxRef = useRef<HTMLButtonElement>(null)

    const keyActions = new Map([
        ['Enter', onToggle],
        ['F2', onEdit],
        ['Delete', onDelete],
        ['Backspace', onDelete],
    ])

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const action = keyActions.get(event.key)
        if (!action || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return

        event.preventDefault()
        action()
    }

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>
                <Label
                    onContextMenu={() => checkboxRef.current?.focus()}
                    className='h-9 w-full gap-2.5 px-3.5 font-normal hover:bg-sidebar-accent/70'>
                    <Checkbox ref={checkboxRef} data-group-id={id} checked={isVisible} onCheckedChange={onToggle} onKeyDown={handleKeyDown} />
                    <ColorSwatch className={resolveGroupColor(color)} />
                    <span className={cn('min-w-0 truncate leading-normal', !isVisible && 'text-muted-foreground')}>{name}</span>
                </Label>
            </ContextMenuTrigger>
            <ContextMenuContent>
                <ContextMenuItem onSelect={onEdit}>{messages.edit}</ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onSelect={onDelete} className={DESTRUCTIVE_MENU_ITEM_CLASS}>
                    {messages.delete}
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
    )
}
