'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, ArrowRightLeft } from 'lucide-react'
import type { FC } from 'react'
import type { z } from 'zod'
import { driveMoveListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import { DRIVE_MOVE_ACTIONS, type DriveMove } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { DRIVE_MOVE_ACTION_LABEL } from '@features/gumyo/drive-label/drive-label.constant'
import { StorageTierText } from '@features/gumyo/drive-label/storage-tier-text'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { DRIVE_MOVE_LIST_PATH, type driveMoveListSchema } from '@widgets/gumyo/drive-admin/drive-admin-query'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type DriveMoveListProps = {
    query: z.output<typeof driveMoveListSchema>
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const ACTION_OPTIONS = DRIVE_MOVE_ACTIONS.map((action) => ({ value: action, label: DRIVE_MOVE_ACTION_LABEL[action] }))

const getActionLabel = (action: string) => ACTION_OPTIONS.find(({ value }) => value === action)?.label ?? action

const getConditions = ({ action, from, to, assetId }: DriveMoveListProps['query'], firstName?: string): readonly ListCondition[] => [
    ...(action ? [{ name: '동작', value: DRIVE_MOVE_ACTION_LABEL[action], params: ['action'] }] : []),
    ...createPeriodConditions({ from, to }),
    ...(assetId === undefined ? [] : [{ name: '파일', value: firstName ?? '고른 파일', params: ['assetId'] }]),
]

export const DriveMoveList: FC<DriveMoveListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...driveMoveListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(DRIVE_MOVE_LIST_PATH, query, { page }),
    })
    const firstMove = isPlaceholderData ? undefined : data?.data[0]
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: firstMove?.userEmail })

    const address = { pathname: DRIVE_MOVE_LIST_PATH, query }

    const columns: readonly ResourceTableColumn<DriveMove>[] = [
        { key: 'createdAt', label: '시각', isPriority: true, render: ({ createdAt }) => <Timestamp value={createdAt} /> },
        {
            key: 'file',
            label: '파일',
            isPriority: true,
            render: ({ originalName }) => (
                <span title={originalName} className='block max-w-32 truncate leading-normal font-medium md:max-w-64'>
                    {originalName}
                </span>
            ),
        },
        {
            key: 'owner',
            label: '소유자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        { key: 'action', label: '동작', isPriority: true, className: 'whitespace-nowrap', render: ({ action }) => getActionLabel(action) },
        {
            key: 'tiers',
            label: '전과 후',
            render: ({ fromTier, toTier }) => (
                <span className='flex items-center gap-1.5'>
                    <StorageTierText storageTiers={fromTier} />
                    <ArrowRight aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' />
                    <span className='sr-only'>에서</span>
                    <StorageTierText storageTiers={toTier} />
                </span>
            ),
        },
        {
            key: 'reason',
            label: '사유',
            render: ({ reason }) => (
                <span title={reason} className='block max-w-64 truncate leading-normal'>
                    {reason}
                </span>
            ),
        },
    ]

    return (
        <ConsolePage
            title='이동 기록'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='이동 기록'
                    conditions={[...getConditions(query, firstMove?.originalName), ...(userCondition ? [userCondition] : [])]}>
                    <ListToggleGroup {...address} label='동작' param='action' allLabel='전체' options={ACTION_OPTIONS} />
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    <ListDateRange {...address} label='기간' />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='이동 기록 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id.toString()}
                getRowName={({ originalName }) => originalName}
                empty={{ title: '이동 기록이 없습니다', icon: <ArrowRightLeft /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
