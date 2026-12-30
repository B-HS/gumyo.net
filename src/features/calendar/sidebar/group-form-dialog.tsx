'use client'

import { type FC, useRef } from 'react'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import { CalendarGroupForm } from '@features/calendar-group-form/calendar-group-form'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import type { EventColor } from '@shared/constants/event-color'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type GroupFormDialogProps = {
    open: boolean
    /** `null` makes a new group. */
    group: CalendarGroup | null
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus: (event: Event) => void
}

const { common, group: messages } = CALENDAR_MESSAGES
const BUSY_LABEL = '저장하는 중'
const DEFAULT_GROUP_COLOR: EventColor = 'bg-blue-500'

export const GroupFormDialog: FC<GroupFormDialogProps> = ({ open, group, onOpenChange, onCloseAutoFocus }) => {
    const initialFocusRef = useRef<HTMLInputElement>(null)

    const { createGroup, changeGroup } = useCalendar()

    const save = (values: CalendarGroupFormValues) => (group ? changeGroup(group.id, values) : createGroup(values))

    return (
        <SubmitDialog
            slot='group-form-dialog'
            open={open}
            title={group ? messages.edit : messages.create}
            initialFocusRef={initialFocusRef}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={onCloseAutoFocus}>
            {({ isPending, submit }) => (
                <CalendarGroupForm
                    labels={messages.fields}
                    submitLabel={common.save}
                    cancelLabel={common.cancel}
                    busyLabel={BUSY_LABEL}
                    defaultValues={{ name: group?.name ?? '', color: group?.color ?? DEFAULT_GROUP_COLOR }}
                    isPending={isPending}
                    onSubmit={(values) => submit(save(values))}
                />
            )}
        </SubmitDialog>
    )
}
