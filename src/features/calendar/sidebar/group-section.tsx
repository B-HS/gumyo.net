'use client'

import { Plus } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { CalendarGroupDeleteDialog } from '@features/calendar-group-form/calendar-group-delete-dialog'
import { useCalendar } from '@features/calendar/calendar-context/calendar-context'
import { GroupFormDialog } from '@features/calendar/sidebar/group-form-dialog'
import { GroupRow } from '@features/calendar/sidebar/group-row'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SectionBar } from '@shared/ui/section-bar'

type GroupDialog = { kind: 'form' | 'delete'; group: CalendarGroup | null; isOpen: boolean }

const { group: messages } = CALENDAR_MESSAGES

export const GroupSection: FC = () => {
    const listRef = useRef<HTMLUListElement>(null)
    const addButtonRef = useRef<HTMLButtonElement>(null)
    const returnGroupIdRef = useRef<string | null>(null)

    const [dialog, setDialog] = useState<GroupDialog>({ kind: 'form', group: null, isOpen: false })

    const { groups, changeGroup, removeGroup } = useCalendar()

    const openDialog = (kind: GroupDialog['kind'], group: CalendarGroup | null) => {
        returnGroupIdRef.current = group?.id ?? null
        setDialog({ kind, group, isOpen: true })
    }

    const handleOpenChange = (isOpen: boolean) => setDialog((current) => ({ ...current, isOpen }))

    const handleDeleted = () => {
        returnGroupIdRef.current = null
    }

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        const groupId = returnGroupIdRef.current
        const row = groupId === null ? null : listRef.current?.querySelector<HTMLElement>(`[data-group-id="${CSS.escape(groupId)}"]`)
        const target = row ?? addButtonRef.current
        target?.focus()
    }

    return (
        <section aria-label={messages.title} className='flex min-h-28 flex-1 flex-col'>
            <SectionBar
                variant='rail'
                title={messages.title}
                count={groups.length}
                end={
                    <BarIconButton ref={addButtonRef} label={messages.create} onClick={() => openDialog('form', null)}>
                        <Plus aria-hidden='true' />
                    </BarIconButton>
                }
            />
            <ScrollFrame className='flex-1'>
                <ul ref={listRef}>
                    {groups.map((group) => (
                        <li key={group.id}>
                            <GroupRow
                                group={group}
                                onToggle={() => void changeGroup(group.id, { isVisible: !group.isVisible })}
                                onEdit={() => openDialog('form', group)}
                                onDelete={() => openDialog('delete', group)}
                            />
                        </li>
                    ))}
                </ul>
            </ScrollFrame>
            <GroupFormDialog
                open={dialog.isOpen && dialog.kind === 'form'}
                group={dialog.group}
                onOpenChange={handleOpenChange}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
            {dialog.kind === 'delete' && dialog.group ? (
                <CalendarGroupDeleteDialog
                    key={dialog.group.id}
                    open={dialog.isOpen}
                    group={dialog.group}
                    groups={groups}
                    onDelete={removeGroup}
                    onOpenChange={handleOpenChange}
                    onDeleted={handleDeleted}
                    onCloseAutoFocus={handleCloseAutoFocus}
                />
            ) : null}
        </section>
    )
}
