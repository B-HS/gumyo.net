'use client'

import { type FC, useId, useState } from 'react'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { UNGROUPED } from '@entities/hub-calendar/hub-calendar.validate'
import { isApiError, isNotFoundError } from '@shared/api/api-error'
import { resolveGroupColor } from '@shared/constants/event-color'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FormField } from '@shared/ui/form-field'
import { formatCount } from '@shared/ui/format-count'
import { SwatchSelect } from '@shared/ui/swatch-select'

type CalendarGroupDeleteDialogProps = {
    group: CalendarGroup
    /** Every group of the user as it is known now. */
    groups: readonly CalendarGroup[]
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Rejects with the error of the hub. Without `moveTo` the hub refuses a group that has events. */
    onDelete: (request: { id: string; moveTo?: string }) => Promise<unknown>
    onDeleted?: () => void
    onCloseAutoFocus: (event: Event) => void
}

const HAS_EVENTS_CODE = 'CALENDAR_GROUP_HAS_EVENTS'
const UNGROUPED_OPTION = { value: UNGROUPED, label: '그룹 없음으로 두기', swatch: { className: 'bg-transparent' } }

/**
 * Asks before a group is deleted, and where its events go when it has any.
 * An event may arrive while the dialog is open. The hub refuses then, the groups are read again, and the same dialog asks for the place.
 * A group that is already gone counts as deleted.
 */
export const CalendarGroupDeleteDialog: FC<CalendarGroupDeleteDialogProps> = ({
    group: openedGroup,
    groups,
    open,
    onOpenChange,
    onDelete,
    onDeleted,
    onCloseAutoFocus,
}) => {
    const [isRefused, setIsRefused] = useState(false)
    const [chosenTarget, setChosenTarget] = useState<string>(UNGROUPED)
    const selectId = useId()

    const { id, name, eventCount = 0 } = groups.find((group) => group.id === openedGroup.id) ?? openedGroup
    const hasEvents = eventCount > 0 || isRefused
    const options = [
        UNGROUPED_OPTION,
        ...groups
            .filter((group) => group.id !== id)
            .map((group) => ({ value: group.id, label: `'${group.name}' 그룹으로 옮기기`, swatch: { className: resolveGroupColor(group.color) } })),
    ]
    const moveTo = options.some(({ value }) => value === chosenTarget) ? chosenTarget : UNGROUPED

    const getDescription = () => {
        if (!hasEvents) return '이 그룹에는 일정이 없습니다. 되돌릴 수 없습니다.'
        const subject = eventCount > 0 ? `일정 ${formatCount(eventCount)}개는` : '이 그룹의 일정은'
        return `${subject} 지워지지 않습니다. 일정을 둘 곳을 고르세요. 지운 그룹은 되돌릴 수 없습니다.`
    }

    const handleOpenChange = (nextOpen: boolean) => {
        setIsRefused(false)
        setChosenTarget(UNGROUPED)
        onOpenChange(nextOpen)
    }

    const handleConfirm = async () => {
        try {
            await onDelete({ id, moveTo: hasEvents ? moveTo : undefined })
        } catch (error) {
            if (isApiError(error) && error.code === HAS_EVENTS_CODE) setIsRefused(true)
            if (!isNotFoundError(error) || groups.some((group) => group.id === moveTo)) return false
        }

        onDeleted?.()
        return true
    }

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={handleOpenChange}
            title={`'${name}' 그룹을 삭제할까요?`}
            description={<span role={isRefused ? 'alert' : undefined}>{getDescription()}</span>}
            cancelLabel='취소'
            confirmLabel='삭제'
            pendingLabel='삭제하는 중'
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}>
            {hasEvents ? (
                <FormField label='일정을 둘 곳' htmlFor={selectId}>
                    <SwatchSelect id={selectId} options={options} value={moveTo} onValueChange={setChosenTarget} className='w-full' />
                </FormField>
            ) : null}
        </ConfirmDialog>
    )
}
