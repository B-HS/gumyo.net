'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import type { FC } from 'react'
import { adminCalendarEventsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import type { AdminCalendarEvent } from '@entities/gumyo/calendar-admin/calendar-admin.schema'
import { EVENT_STATUSES } from '@entities/hub-calendar/hub-calendar.validate'
import { EventPeriod } from '@features/gumyo/event-period/event-period'
import { GroupLabel } from '@features/gumyo/group-label/group-label'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { type CalendarEventListAddress, toCalendarListQuery } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { createOwnerColumn } from '@widgets/gumyo/calendar-admin/create-owner-column'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type CalendarEventListProps = {
    query: CalendarEventListAddress
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/calendar/events'
const DEFAULT_SORT = { key: 'start', order: 'desc' } as const
const UNKNOWN_GROUP_TEXT = '고른 그룹'
const EVENT_STATUS = {
    confirmed: { tone: 'success', label: '확정' },
    tentative: { tone: 'warning', label: '미정' },
    cancelled: { tone: 'neutral', label: '취소' },
} as const satisfies Record<(typeof EVENT_STATUSES)[number], StatusBadgeProps>
const STATUS_OPTIONS = EVENT_STATUSES.map((status) => ({ value: status, label: EVENT_STATUS[status].label }))

const COLUMNS: readonly ResourceTableColumn<AdminCalendarEvent>[] = [
    {
        key: 'title',
        label: '제목',
        isPriority: true,
        render: ({ title }) => (
            <span title={title} className='block max-w-40 truncate leading-normal font-medium md:max-w-80'>
                {title}
            </span>
        ),
    },
    {
        key: 'period',
        label: '시작과 끝',
        sortKey: DEFAULT_SORT.key,
        firstOrder: DEFAULT_SORT.order,
        isPriority: true,
        render: (event) => <EventPeriod period={event} />,
    },
    {
        key: 'timezone',
        label: '시간대',
        render: ({ timezone }) => <span className='font-mono text-2xs text-muted-foreground'>{timezone}</span>,
    },
    { key: 'group', label: '그룹', render: ({ groupName, groupColor }) => <GroupLabel name={groupName} color={groupColor} className='max-w-56' /> },
    { key: 'status', label: '상태', render: ({ status }) => (status ? <StatusBadge {...EVENT_STATUS[status]} /> : null) },
    { key: 'recurring', label: '반복', render: ({ isRecurring }) => (isRecurring ? '반복' : null) },
]

/** Events of every user. Their times are those on the clock of the owner, and notes and places are not here. */
export const CalendarEventList: FC<CalendarEventListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...adminCalendarEventsQueryOptions(toCalendarListQuery(query)),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const firstEvent = isPlaceholderData ? undefined : data?.data[0]
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: firstEvent?.userEmail })

    const address = { pathname: PATHNAME, query }
    const conditions: readonly (ListCondition | null)[] = [
        query.status ? { name: '상태', value: EVENT_STATUS[query.status].label, params: ['status'] } : null,
        userCondition,
        query.groupId ? { name: '그룹', value: firstEvent?.groupName ?? UNKNOWN_GROUP_TEXT, params: ['groupId'] } : null,
        ...createPeriodConditions(query),
    ]

    return (
        <ConsolePage
            title='일정'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='일정'
                    search={{ label: '제목', placeholder: '제목' }}
                    conditions={conditions.filter((condition) => condition !== null)}>
                    <ListSelect {...address} label='상태' param='status' allLabel='전체 상태' options={STATUS_OPTIONS} />
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    <ListDateRange {...address} label='기간' />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='일정 목록'
                columns={[createOwnerColumn(canOpenUsers), ...COLUMNS]}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ uid, userId }) => `${userId}/${uid}`}
                getRowName={({ title }) => title}
                defaultSort={DEFAULT_SORT}
                empty={{ title: '일정이 없습니다', icon: <CalendarDays /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
