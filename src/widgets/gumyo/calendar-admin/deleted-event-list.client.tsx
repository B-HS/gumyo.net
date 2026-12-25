'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CalendarX2 } from 'lucide-react'
import type { FC } from 'react'
import { deletedCalendarEventsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import type { DeletedCalendarEvent } from '@entities/gumyo/calendar-admin/calendar-admin.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { type DeletedEventListAddress, toDeletedEventListQuery } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { createOwnerColumn } from '@widgets/gumyo/calendar-admin/create-owner-column'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type DeletedEventListProps = {
    query: DeletedEventListAddress
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/calendar/deleted'
const DEFAULT_SORT = { key: 'deletedAt', order: 'desc' } as const

const COLUMNS: readonly ResourceTableColumn<DeletedCalendarEvent>[] = [
    {
        key: 'uid',
        label: '일정 번호',
        isPriority: true,
        render: ({ uid }) => (
            <span title={uid} className='block max-w-40 truncate font-mono text-2xs leading-normal md:max-w-120'>
                {uid}
            </span>
        ),
    },
    {
        key: 'deletedAt',
        label: '지운 시각',
        sortKey: DEFAULT_SORT.key,
        firstOrder: DEFAULT_SORT.order,
        isPriority: true,
        render: ({ deletedAt }) => <Timestamp value={deletedAt} />,
    },
]

export const DeletedEventList: FC<DeletedEventListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...deletedCalendarEventsQueryOptions(toDeletedEventListQuery(query)),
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
            title='삭제 기록'
            description='휴대폰 달력과의 동기화 문제를 찾을 때 씁니다.'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='삭제 기록'
                    search={{ label: '일정 번호', placeholder: '일정 번호' }}
                    conditions={[userCondition, ...createPeriodConditions(query)].filter((condition) => condition !== null)}>
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    <ListDateRange {...address} label='지운 기간' />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='삭제한 일정 목록'
                columns={[createOwnerColumn(canOpenUsers), ...COLUMNS]}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ uid, userId, deletedAt }) => `${userId}/${uid}/${deletedAt}`}
                getRowName={({ uid }) => uid}
                defaultSort={DEFAULT_SORT}
                empty={{ title: '삭제한 일정이 없습니다', icon: <CalendarX2 /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
