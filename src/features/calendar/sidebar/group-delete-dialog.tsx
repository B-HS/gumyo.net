'use client'

import { type FC, useId, useState } from 'react'
import { formatLabel } from '@sharpening/core/lib/labels'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { UNGROUPED } from '@entities/hub-calendar/hub-calendar.validate'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { GROUP_COLOR_FALLBACK, resolveGroupColor } from '@shared/constants/event-color'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FormField } from '@shared/ui/form-field'
import { SwatchSelect } from '@shared/ui/swatch-select'

export type GroupDeleteDialogProps = {
    open: boolean
    group: CalendarGroup
    onOpenChange: (open: boolean) => void
    onDeleted: () => void
    onCloseAutoFocus: (event: Event) => void
}

const { common, group: messages } = CALENDAR_MESSAGES
const PENDING_LABEL = '삭제하는 중'

/** Asks where the events go when the group has some. The count follows the group list, so a refusal of the hub turns the plain question into that one. */
export const GroupDeleteDialog: FC<GroupDeleteDialogProps> = ({ open, group: openedGroup, onOpenChange, onDeleted, onCloseAutoFocus }) => {
    const [chosenTarget, setChosenTarget] = useState<string>(UNGROUPED)

    const targetId = useId()
    const { groups, removeGroup } = useCalendar()

    const { id, name, eventCount = 0 } = groups.find((group) => group.id === openedGroup.id) ?? openedGroup
    const hasEvents = eventCount > 0
    const options = [
        { value: UNGROUPED, label: messages.noGroup, swatch: { className: GROUP_COLOR_FALLBACK } },
        ...groups
            .filter((group) => group.id !== id)
            .map((group) => ({ value: group.id, label: group.name, swatch: { className: resolveGroupColor(group.color) } })),
    ]
    const moveTo = options.some(({ value }) => value === chosenTarget) ? chosenTarget : UNGROUPED

    const handleOpenChange = (nextOpen: boolean) => {
        setChosenTarget(UNGROUPED)
        onOpenChange(nextOpen)
    }

    const handleConfirm = async () => {
        const isDeleted = await removeGroup(id, hasEvents ? moveTo : undefined)
        if (isDeleted) onDeleted()
        return isDeleted
    }

    return (
        <ConfirmDialog
            open={open}
            title={messages.delete}
            description={formatLabel(messages.deleteDescription, { name })}
            cancelLabel={common.cancel}
            confirmLabel={common.delete}
            pendingLabel={PENDING_LABEL}
            onOpenChange={handleOpenChange}
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}>
            {hasEvents ? (
                <FormField label={formatLabel(messages.moveDescription, { count: eventCount })} htmlFor={targetId}>
                    <SwatchSelect id={targetId} options={options} value={moveTo} onValueChange={setChosenTarget} className='w-full' />
                </FormField>
            ) : null}
        </ConfirmDialog>
    )
}
