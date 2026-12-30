'use client'

import { ArrowDown, ArrowUp, CalendarDays, Plus } from 'lucide-react'
import Link from 'next/link'
import { type FC, type MouseEvent, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@sharpening/core/components/button'
import { useReorderGroups } from '@entities/gumyo/own-calendar/own-calendar.query'
import { useCalendarGroups, useDeleteGroup } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { CalendarGroupDeleteDialog } from '@features/calendar-group-form/calendar-group-delete-dialog'
import { GroupLabel } from '@features/gumyo/group-label/group-label'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { ROW_ICON_COLUMN_CLASS_NAME } from '@features/gumyo/resource-table/row-icon-column.constant'
import { RowMenuButton } from '@features/gumyo/resource-table/row-menu-button'
import { useRowFocusReturn } from '@features/gumyo/resource-table/use-row-focus-return'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { CountText } from '@shared/ui/count-text'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { EventGroupDialog } from '@widgets/gumyo/event-group-list/event-group-dialog.client'
import { EventGroupVisibleSwitch } from '@widgets/gumyo/event-group-list/event-group-visible-switch.client'

type GroupDialog = { action: 'create' } | { action: 'edit' | 'delete'; group: CalendarGroup }

const ADDRESS = { pathname: '/manage/calendar/groups', query: {} }
const EVENTS_PATHNAME = '/manage/calendar/events'
const MOVES = [
    { offset: -1, label: '위로', Icon: ArrowUp },
    { offset: 1, label: '아래로', Icon: ArrowDown },
] as const
const ICON_BUTTON_CLASS_NAME = 'text-muted-foreground hover:text-foreground'

const sortByIds = (groups: readonly CalendarGroup[], groupIds: readonly string[]) => {
    const getPosition = ({ id }: CalendarGroup) => (groupIds.includes(id) ? groupIds.indexOf(id) : groupIds.length)
    return groups.toSorted((a, b) => getPosition(a) - getPosition(b))
}

/** Groups of the signed-in user. A new order is shown at once and is dropped when the saved one has been read. */
export const EventGroupList: FC = () => {
    const [pendingOrder, setPendingOrder] = useState<readonly string[] | null>(null)
    const [dialog, setDialog] = useState<GroupDialog | null>(null)
    const [dialogKey, setDialogKey] = useState(0)
    const [isDialogOpen, setIsDialogOpen] = useState(false)

    const { contentRef, returnFocusToRow } = useRowFocusReturn()
    const { data, isError, refetch } = useCalendarGroups()
    const { mutate: reorder } = useReorderGroups()
    const { mutateAsync: deleteGroup } = useDeleteGroup()

    const groups = data && pendingOrder ? sortByIds(data, pendingOrder) : data

    const openDialog = (nextDialog: GroupDialog) => {
        setDialog(nextDialog)
        setDialogKey((key) => key + 1)
        setIsDialogOpen(true)
    }

    const handleMove = (groupId: string, offset: number) => (event: MouseEvent<HTMLButtonElement>) => {
        const button = event.currentTarget
        const groupIds = (groups ?? []).map(({ id }) => id)
        const from = groupIds.indexOf(groupId)
        const neighborId = groupIds[from + offset]
        if (from < 0 || neighborId === undefined) return

        const nextOrder = groupIds.with(from, neighborId).with(from + offset, groupId)
        flushSync(() => setPendingOrder(nextOrder))
        button.focus()
        reorder(nextOrder, { onSettled: () => setPendingOrder(null) })
    }

    const handleDeleteCloseFocus = (groupId: string) => (event: Event) => returnFocusToRow(event, groupId)

    const columns: readonly ResourceTableColumn<CalendarGroup>[] = [
        {
            key: 'order',
            label: '순서',
            isPriority: true,
            className: 'w-20 py-0! pe-0!',
            render: ({ id, name }) => (
                <div className='flex'>
                    {MOVES.map(({ offset, label, Icon }) => (
                        <Button
                            key={label}
                            variant='ghost'
                            size='bar-icon'
                            aria-label={`${name} ${label}`}
                            aria-disabled={groups?.at(offset === -1 ? 0 : -1)?.id === id || undefined}
                            onClick={handleMove(id, offset)}
                            className={`${ICON_BUTTON_CLASS_NAME} w-8 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent`}>
                            <Icon aria-hidden='true' />
                        </Button>
                    ))}
                </div>
            ),
        },
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: ({ name, color }) => <GroupLabel name={name} color={color} className='max-w-32 font-medium md:max-w-80' />,
        },
        {
            key: 'eventCount',
            label: '일정 수',
            align: 'end',
            render: ({ id, name, eventCount }) =>
                eventCount === undefined ? null : (
                    <Link
                        href={createListHref(EVENTS_PATHNAME, { groupId: id }, {})}
                        prefetch={false}
                        aria-label={`${name} 일정 ${eventCount}개 보기`}
                        className='underline-offset-4 hover:underline'>
                        <CountText value={eventCount} />
                    </Link>
                ),
        },
        { key: 'visible', label: '보임', isPriority: true, render: (group) => <EventGroupVisibleSwitch group={group} /> },
        {
            key: 'menu',
            label: '메뉴',
            isPriority: true,
            className: ROW_ICON_COLUMN_CLASS_NAME,
            render: (group) => (
                <ActionMenu
                    trigger={<RowMenuButton aria-label={`${group.name} 그룹 메뉴`} rowId={group.id} />}
                    items={[
                        { key: 'edit', label: '이름과 색 바꾸기', onSelect: () => openDialog({ action: 'edit', group }) },
                        { key: 'delete', label: '삭제', isDestructive: true, onSelect: () => openDialog({ action: 'delete', group }) },
                    ]}
                />
            ),
        },
    ]

    const renderDialog = () => {
        if (dialog === null) return null

        const dialogProps = { open: isDialogOpen, onOpenChange: setIsDialogOpen }
        if (dialog.action === 'create') return <EventGroupDialog key={dialogKey} {...dialogProps} />
        if (dialog.action === 'edit') return <EventGroupDialog key={dialogKey} {...dialogProps} group={dialog.group} />

        return (
            <CalendarGroupDeleteDialog
                key={dialogKey}
                {...dialogProps}
                group={dialog.group}
                groups={groups ?? []}
                onDelete={deleteGroup}
                onCloseAutoFocus={handleDeleteCloseFocus(dialog.group.id)}
            />
        )
    }

    return (
        <>
            <ConsolePage
                title='일정 그룹'
                end={<BarButton label='그룹 추가' icon={<Plus />} tone='primary' onClick={() => openDialog({ action: 'create' })} />}
                bottom={<ListFooter {...ADDRESS} pagination={groups && { total: groups.length }} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...ADDRESS}
                        label='일정 그룹 목록'
                        columns={columns}
                        rows={groups}
                        getRowId={({ id }) => id}
                        getRowName={({ name }) => name}
                        empty={{ title: '일정 그룹이 없습니다', icon: <CalendarDays /> }}
                        hasFailed={isError}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            {renderDialog()}
        </>
    )
}
