'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CalendarDays, Plus } from 'lucide-react'
import Link from 'next/link'
import { type FC, useState } from 'react'
import { calendarEventListQueryOptions, calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarEventListItem } from '@entities/hub-calendar/hub-calendar.type'
import { UNGROUPED } from '@entities/hub-calendar/hub-calendar.validate'
import { formatRecurrence } from '@features/gumyo/event-label/recurrence-text'
import { EventPeriod } from '@features/gumyo/event-period/event-period'
import { GroupLabel } from '@features/gumyo/group-label/group-label'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createDetailHref, createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatDateOnly } from '@shared/lib/date-only'
import { BarButton } from '@shared/ui/bar-button'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { EventCreateDialog } from '@widgets/gumyo/event-list/event-create-dialog.client'
import { EVENT_SEARCH_MAX_LENGTH, type EventListAddress } from '@widgets/gumyo/event-list/event-list-query'

type EventListProps = { query: EventListAddress; timezone: string }

const PATHNAME = '/manage/calendar/events'
const DEFAULT_SORT = { key: 'start', order: 'desc' } as const
const NO_GROUP_TEXT = '그룹 없음'
const UNKNOWN_GROUP_TEXT = '고른 그룹'
const RECURRING_TEXT = '반복'
const SINGLE_TEXT = '한 번'
const RECURRING_OPTIONS = [
    { value: 'true', label: RECURRING_TEXT },
    { value: 'false', label: SINGLE_TEXT },
]
const SORT_OPTIONS = [
    { value: 'start', label: '시작 순' },
    { value: 'created', label: '만든 날 순' },
    { value: 'updated', label: '고친 날 순' },
]

/** Events of the visitor as they are stored, so a recurring event is one row with the dates of its first occurrence. */
export const EventList: FC<EventListProps> = ({ query, timezone }) => {
    const [isCreateOpen, setIsCreateOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...calendarEventListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const { data: groups = [], isPending: isGroupsPending } = useQuery(calendarGroupsQueryOptions())
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })

    const address = { pathname: PATHNAME, query }
    const sortAddress = { pathname: PATHNAME, query: { ...query, sort: query.sort ?? DEFAULT_SORT.key, order: undefined } }
    const listSearch = createListSearch(query)
    const groupOptions = [{ value: UNGROUPED, label: NO_GROUP_TEXT }, ...groups.map(({ id, name }) => ({ value: id, label: name }))]
    const conditions: readonly (ListCondition | null)[] = [
        query.groupId
            ? { name: '그룹', value: groupOptions.find(({ value }) => value === query.groupId)?.label ?? UNKNOWN_GROUP_TEXT, params: ['groupId'] }
            : null,
        query.isRecurring === undefined ? null : { name: '반복', value: query.isRecurring ? RECURRING_TEXT : SINGLE_TEXT, params: ['isRecurring'] },
        ...createPeriodConditions(query),
    ]
    const columns: readonly ResourceTableColumn<CalendarEventListItem>[] = [
        {
            key: 'title',
            label: '제목',
            isPriority: true,
            render: ({ id, title }) => (
                <Link
                    href={createDetailHref(`${PATHNAME}/${encodeURIComponent(id)}`, listSearch)}
                    prefetch={false}
                    title={title}
                    className='block max-w-40 truncate leading-normal font-medium hover:underline md:max-w-80'>
                    {title}
                </Link>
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
            key: 'group',
            label: '그룹',
            render: ({ groupId }) => {
                if (groupId === null) return <GroupLabel name={null} color={null} />

                const group = groups.find(({ id }) => id === groupId)
                return group ? <GroupLabel name={group.name} color={group.color} className='max-w-56' /> : null
            },
        },
        {
            key: 'recurrence',
            label: '반복',
            render: (event) => {
                const text = formatRecurrence(event)
                return text ? (
                    <span title={text} className='block max-w-72 truncate leading-normal'>
                        {text}
                    </span>
                ) : null
            },
        },
        {
            key: 'nextOccurrence',
            label: '다음 회차',
            render: ({ nextOccurrence }) => (
                <span className='font-mono text-2xs text-muted-foreground tabular-nums'>
                    {nextOccurrence === null ? '지남' : formatDateOnly(nextOccurrence)}
                </span>
            ),
        },
    ]

    return (
        <>
            <ConsolePage
                title='일정'
                scrollKey={listSearch}
                end={<BarButton label='새 일정' icon={<Plus />} tone='primary' disabled={isGroupsPending} onClick={() => setIsCreateOpen(true)} />}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='일정'
                        search={{ label: '제목, 설명, 장소', placeholder: '제목, 설명, 장소', maxLength: EVENT_SEARCH_MAX_LENGTH }}
                        conditions={conditions.filter((condition) => condition !== null)}>
                        <ListSelect {...address} label='그룹' param='groupId' allLabel='전체 그룹' options={groupOptions} />
                        <ListToggleGroup {...address} label='반복 여부' param='isRecurring' allLabel='전체' options={RECURRING_OPTIONS} />
                        <ListDateRange {...address} label='기간' />
                        <ListSelect {...sortAddress} label='정렬' param='sort' options={SORT_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <ResourceTable
                    {...address}
                    label='일정 목록'
                    columns={columns}
                    rows={isPastEnd ? undefined : data?.data}
                    getRowId={({ id }) => id}
                    getRowName={({ title }) => title}
                    defaultSort={DEFAULT_SORT}
                    empty={{ title: '일정이 없습니다', icon: <CalendarDays /> }}
                    hasFailed={isError}
                    isRefreshing={isPlaceholderData}
                    onRetry={() => refetch()}
                />
            </ConsolePage>
            <EventCreateDialog open={isCreateOpen} groups={groups} timezone={timezone} onOpenChange={setIsCreateOpen} />
        </>
    )
}
