'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { logEventListQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import { PairedList, type PairedListItem } from '@features/gumyo/paired-list/paired-list'
import { RequestStatus } from '@features/gumyo/request-table/request-status'
import { SeverityBadge } from '@features/gumyo/severity-badge/severity-badge'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { RECENT_COUNT, RECENT_ERRORS_QUERY, RECENT_REQUESTS_QUERY, RECENT_USERS_QUERY } from '@widgets/gumyo/admin-overview/recent-query.constant'

export type RecentListsProps = { canReadLogs: boolean; canListUsers: boolean; canOpenUsers: boolean }

type RecentQuery = { data: unknown; isError: boolean; isFetching: boolean; refetch: () => unknown }

const renderPlaceholder = (name: string, { data, isError, isFetching, refetch }: RecentQuery) => {
    if (data) return undefined
    if (!isError) return <ListSkeleton label={`${name} 불러오는 중`} count={RECENT_COUNT} hasTrailing hasClosingLine={false} />

    return <LoadError {...LOAD_ERROR_LABELS} title={`${name} 목록을 불러오지 못했습니다`} isRetrying={isFetching} onRetry={() => void refetch()} />
}

const createMoreFoot = (href: string, name: string) => ({
    actions: <SectionMoreLink variant='cell' href={href} label='전체 보기' ariaLabel={`${name} 전체 보기`} />,
})

/** Newest requests, users and errors side by side. A list that the viewer may not read is neither shown nor asked for. */
export const RecentLists: FC<RecentListsProps> = ({ canReadLogs, canListUsers, canOpenUsers }) => {
    const requests = useQuery({ ...requestLogListQueryOptions(RECENT_REQUESTS_QUERY), enabled: canReadLogs })
    const users = useQuery({ ...userListQueryOptions(RECENT_USERS_QUERY), enabled: canListUsers })
    const errors = useQuery({ ...logEventListQueryOptions(RECENT_ERRORS_QUERY), enabled: canReadLogs })

    const requestList: PairedListItem = {
        id: 'requests',
        title: '최근 요청',
        emptyTitle: '요청이 없습니다.',
        placeholder: renderPlaceholder('최근 요청', requests),
        foot: createMoreFoot('/admin/logs/requests', '최근 요청'),
        rows: (requests.data?.data ?? []).map(({ id, method, path, statusCode, durationMs, createdAt }) => (
            <ListRow
                key={id}
                title={path}
                leading={<span className='w-11 font-mono text-2xs text-muted-foreground'>{method}</span>}
                trailing={
                    <>
                        <RequestStatus statusCode={statusCode} />
                        <span className='w-16 text-end font-mono tabular-nums max-sm:hidden'>
                            {durationMs === null ? null : `${formatCount(durationMs)}ms`}
                        </span>
                        <Timestamp value={createdAt} format='time' />
                    </>
                }
            />
        )),
    }
    const userList: PairedListItem = {
        id: 'users',
        title: '최근 가입',
        emptyTitle: '사용자가 없습니다.',
        placeholder: renderPlaceholder('최근 가입', users),
        foot: createMoreFoot('/admin/users', '최근 가입'),
        rows: (users.data?.data ?? []).map(({ id, email, name, createdAt }) => (
            <ListRow
                key={id}
                title={email}
                href={canOpenUsers ? `/admin/users/${encodeURIComponent(id)}` : undefined}
                prefetch={false}
                trailing={
                    <>
                        <span className='max-w-40 truncate leading-normal max-sm:hidden'>{name}</span>
                        <Timestamp value={createdAt} format='date' titlePrefix='가입' />
                    </>
                }
            />
        )),
    }
    const errorList: PairedListItem = {
        id: 'errors',
        title: '최근 오류',
        emptyTitle: '오류가 없습니다.',
        placeholder: renderPlaceholder('최근 오류', errors),
        foot: createMoreFoot('/admin/logs?state=all&severityGte=40', '최근 오류'),
        rows: (errors.data?.data ?? []).map(({ id, severity, errorCode, errorDescription, service, createdAt }) => (
            <ListRow
                key={id}
                title={errorCode}
                linkTitle={[errorCode, errorDescription].filter(Boolean).join(' · ')}
                href={`/admin/logs/${id}`}
                prefetch={false}
                leading={
                    <span className='w-12'>
                        <SeverityBadge severity={severity} />
                    </span>
                }
                trailing={
                    <>
                        <span className='max-w-40 truncate leading-normal max-sm:hidden'>{service}</span>
                        <Timestamp value={createdAt} />
                    </>
                }
            />
        )),
    }
    const lists = [...(canReadLogs ? [requestList] : []), ...(canListUsers ? [userList] : []), ...(canReadLogs ? [errorList] : [])]

    return lists.length === 0 ? null : <PairedList lists={lists} rowCount={RECENT_COUNT} />
}
