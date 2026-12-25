'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { logEventListQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import type { LogEvent } from '@entities/gumyo/log-event/log-event.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useRowSelection } from '@features/gumyo/resource-table/use-row-selection'
import { SeverityBadge } from '@features/gumyo/severity-badge/severity-badge'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createDetailHref, createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useLogEventResolution } from '@widgets/gumyo/log-event-detail/use-log-event-resolution'
import { getPlainView } from '@widgets/gumyo/log-event-list/get-log-event-conditions'
import { LogEventActions } from '@widgets/gumyo/log-event-list/log-event-actions.client'
import { ALL_STATES, LOG_EVENT_LIST_PATH, toLogEventListQuery } from '@widgets/gumyo/log-event-list/log-event-list-query'
import { LogEventToolbar, type LogEventToolbarProps } from '@widgets/gumyo/log-event-list/log-event-toolbar.client'

export type LogEventListProps = LogEventToolbarProps & {
    /** Whether the viewer has `log:write`. */
    canWrite: boolean
}

const RETENTION_NOTE = 'INFO 7일, WARN 30일, ERROR 180일 보관'
const EMPTY_BY_VIEW = {
    first: {
        title: '해결할 오류가 없습니다',
        icon: <ScrollText />,
        action: (
            <Button asChild variant='outline' size='sm'>
                <Link href={createListHref(LOG_EVENT_LIST_PATH, {}, { state: ALL_STATES })} scroll={false} prefetch={false}>
                    모든 이벤트 보기
                </Link>
            </Button>
        ),
    },
    all: { title: '로그 이벤트가 없습니다', icon: <ScrollText /> },
} as const
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'

const findNextAction = (leaving: HTMLElement) => {
    const actions = [...(leaving.closest('tbody')?.querySelectorAll<HTMLElement>('[data-slot=resolution-action]') ?? [])]
    const index = actions.indexOf(leaving)
    const nearActions = [...actions.slice(index + 1), ...actions.slice(0, Math.max(index, 0)).toReversed()]

    return () => nearActions.find(({ isConnected }) => isConnected)
}

export const LogEventList: FC<LogEventListProps> = ({ query, canWrite, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...logEventListQueryOptions(toLogEventListQuery(query)),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(LOG_EVENT_LIST_PATH, query, { page }),
    })
    const rows = isPastEnd ? undefined : data?.data
    const selection = useRowSelection(rows?.map(({ id }) => id.toString()) ?? [])
    const { resolve, reopen, isBusy } = useLogEventResolution()
    const actionRef = useFocusHandoff(findNextAction)

    const address = { pathname: LOG_EVENT_LIST_PATH, query }
    const listSearch = createListSearch(query)
    const plainView = getPlainView(query)
    const unresolvedIds = (rows ?? [])
        .filter(({ id, resolvedAt }) => resolvedAt === null && selection.selectedIds.includes(id.toString()))
        .map(({ id }) => id)

    const columns: readonly ResourceTableColumn<LogEvent>[] = [
        { key: 'createdAt', label: '시각', isPriority: true, render: ({ createdAt }) => <Timestamp value={createdAt} /> },
        { key: 'severity', label: '심각도', isPriority: true, render: ({ severity }) => <SeverityBadge severity={severity} /> },
        {
            key: 'service',
            label: '서비스',
            render: ({ service }) => (
                <span title={service} className='block max-w-32 truncate leading-normal'>
                    {service}
                </span>
            ),
        },
        {
            key: 'errorCode',
            label: '오류 코드',
            isPriority: true,
            render: ({ id, errorCode }) => (
                <Link
                    href={createDetailHref(`${LOG_EVENT_LIST_PATH}/${id}`, listSearch)}
                    title={errorCode}
                    prefetch={false}
                    className='block max-w-32 truncate font-mono text-2xs leading-normal font-medium underline-offset-4 hover:underline md:max-w-56'>
                    {errorCode}
                </Link>
            ),
        },
        {
            key: 'description',
            label: '설명',
            render: ({ errorDescription }) =>
                errorDescription ? (
                    <span title={errorDescription} className='block max-w-80 truncate leading-normal'>
                        {errorDescription}
                    </span>
                ) : null,
        },
        {
            key: 'device',
            label: '기기',
            render: ({ deviceId }) =>
                deviceId ? (
                    <span title={deviceId} className='block max-w-32 truncate font-mono text-2xs leading-normal'>
                        {deviceId}
                    </span>
                ) : null,
        },
        {
            key: 'resolution',
            label: '해결',
            render: ({ id, errorCode, resolvedAt }) => (
                <div className='flex items-center justify-between gap-3'>
                    {resolvedAt === null ? <span className={MUTED_CLASS_NAME}>미해결</span> : <Timestamp value={resolvedAt} />}
                    {canWrite ? (
                        <Button
                            ref={actionRef}
                            data-slot='resolution-action'
                            variant='ghost'
                            size='xs'
                            aria-label={`${errorCode} ${resolvedAt === null ? '해결 표시' : '되돌리기'}`}
                            aria-disabled={isBusy || undefined}
                            onClick={() => {
                                if (!isBusy) (resolvedAt === null ? resolve : reopen)(id)
                            }}>
                            {resolvedAt === null ? '해결 표시' : '되돌리기'}
                        </Button>
                    ) : null}
                </div>
            ),
        },
    ]

    return (
        <ConsolePage
            title='로그 이벤트'
            scrollKey={listSearch}
            end={
                canWrite ? (
                    <LogEventActions eventIds={unresolvedIds} onResolveOne={resolve} onResolved={selection.clear} isBusy={isBusy} />
                ) : undefined
            }
            toolbar={<LogEventToolbar query={query} canListUsers={canListUsers} canOpenUsers={canOpenUsers} />}
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} note={RETENTION_NOTE} />}>
            <ResourceTable
                pathname={LOG_EVENT_LIST_PATH}
                query={plainView === null ? query : {}}
                label='로그 이벤트 목록'
                columns={columns}
                rows={rows}
                getRowId={({ id }) => id.toString()}
                getRowName={({ id, errorCode }) => `${errorCode} ${id}`}
                empty={EMPTY_BY_VIEW[plainView ?? 'all']}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
                selection={canWrite ? selection : undefined}
            />
        </ConsolePage>
    )
}
