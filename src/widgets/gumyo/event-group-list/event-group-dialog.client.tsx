'use client'

import { type FC, useRef } from 'react'
import { useCreateGroup, useUpdateGroup } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarGroupFormValues } from '@entities/hub-calendar/hub-calendar.validate'
import type { EventColor } from '@shared/constants/event-color'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { EventGroupForm } from '@widgets/gumyo/event-group-list/event-group-form.client'

type EventGroupDialogProps = {
    /** Group to change. Without it the dialog adds one. */
    group?: CalendarGroup
    open: boolean
    onOpenChange: (open: boolean) => void
}

const DEFAULT_COLOR: EventColor = 'bg-blue-500'

/** Asks for the name and the color of a group. A changed group sends only what differs, so a color outside the nine choices stays. */
export const EventGroupDialog: FC<EventGroupDialogProps> = ({ group, open, onOpenChange }) => {
    const initialFocusRef = useRef<HTMLInputElement>(null)

    const { mutateAsync: createGroup } = useCreateGroup()
    const { mutateAsync: updateGroup } = useUpdateGroup()

    const change = async ({ id, name, color }: CalendarGroup, values: CalendarGroupFormValues) => {
        const changes = { ...(values.name !== name && { name: values.name }), ...(values.color !== color && { color: values.color }) }
        if (Object.keys(changes).length > 0) await updateGroup({ id, changes })
    }

    const save = async (values: CalendarGroupFormValues) => {
        try {
            await (group ? change(group, values) : createGroup(values))
            return true
        } catch {
            return false
        }
    }

    return (
        <SubmitDialog
            slot='event-group-dialog'
            open={open}
            title={group ? '그룹 이름과 색 바꾸기' : '그룹 추가'}
            initialFocusRef={initialFocusRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <EventGroupForm
                    defaultValues={{ name: group?.name ?? '', color: group?.color ?? DEFAULT_COLOR }}
                    submitLabel={group ? '저장' : '추가'}
                    isPending={isPending}
                    onSubmit={(values) => submit(save(values))}
                />
            )}
        </SubmitDialog>
    )
}
