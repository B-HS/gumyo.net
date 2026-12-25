'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { adminCalendarGroupsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import type { AdminCalendarGroup } from '@entities/gumyo/calendar-admin/calendar-admin.schema'
import { GroupLabel } from '@features/gumyo/group-label/group-label'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { EVENT_COLOR_LABEL, isEventColor } from '@shared/constants/event-color'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatCount } from '@shared/ui/format-count'
import type { CalendarGroupListAddress } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { createOwnerColumn } from '@widgets/gumyo/calendar-admin/create-owner-column'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type CalendarGroupListProps = {
    query: CalendarGroupListAddress
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/calendar/groups'
const EVENTS_PATHNAME = '/admin/calendar/events'
const OTHER_COLOR_LABEL = '다른 색'
const NUMBER_CLASS_NAME = 'font-mono text-2xs tabular-nums'

const COLUMNS: readonly ResourceTableColumn<AdminCalendarGroup>[] = [
    {
        key: 'name',
        label: '이름',
        isPriority: true,
        render: ({ id, name }) => (
            <Link
                href={createListHref(EVENTS_PATHNAME, { groupId: id }, {})}
                title={name}
                prefetch={false}
                className='block max-w-40 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-80'>
                {name}
            </Link>
        ),
    },
    {
        key: 'color',
        label: '색',
        render: ({ color }) => <GroupLabel name={isEventColor(color) ? EVENT_COLOR_LABEL[color] : OTHER_COLOR_LABEL} color={color} />,
    },
    { key: 'sortOrder', label: '순서', align: 'end', className: NUMBER_CLASS_NAME, render: ({ sortOrder }) => sortOrder },
    {
        key: 'visible',
        label: '보임',
        render: ({ isVisible }) => <StatusBadge tone={isVisible ? 'success' : 'neutral'} label={isVisible ? '보임' : '숨김'} />,
    },
    {
        key: 'eventCount',
        label: '일정 수',
        align: 'end',
        isPriority: true,
        className: NUMBER_CLASS_NAME,
        render: ({ eventCount }) => formatCount(eventCount),
    },
]

export const CalendarGroupList: FC<CalendarGroupListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...adminCalendarGroupsQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })

    const address = { pathname: PATHNAME, query }

    return (
        <ConsolePage
            title='일정 그룹'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='일정 그룹'
                    search={{ label: '이름', placeholder: '이름' }}
                    conditions={userCondition ? [userCondition] : []}>
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='일정 그룹 목록'
                columns={[createOwnerColumn(canOpenUsers), ...COLUMNS]}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id}
                getRowName={({ name }) => name}
                empty={{ title: '일정 그룹이 없습니다', icon: <CalendarDays /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
