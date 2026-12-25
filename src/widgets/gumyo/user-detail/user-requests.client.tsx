'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import type { FC } from 'react'
import { createPortal } from 'react-dom'
import type { RequestLogListQuery } from '@entities/gumyo/request-log/request-log.api'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { REQUEST_LOG_COLUMNS } from '@features/gumyo/request-table/request-columns'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { FilterBar } from '@shared/ui/filter-bar'
import { DEFAULT_REQUEST_DAYS, type UserDetailAddress } from '@widgets/gumyo/user-detail/user-detail-query'

type UserRequestsProps = {
    pathname: string
    address: UserDetailAddress
    query: RequestLogListQuery
    /** Element below the scroll area that receives the page navigation. */
    bottomSlot: HTMLElement | null
}

const NO_CONDITIONS = {}

export const UserRequests: FC<UserRequestsProps> = ({ pathname, address, query, bottomSlot }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...requestLogListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: address.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(pathname, address, { page }),
    })

    const hasPeriod = address.from !== undefined || address.to !== undefined

    return (
        <>
            <FilterBar>
                <ListDateRange pathname={pathname} query={address} label='기간' />
                {hasPeriod ? null : (
                    <span className='flex shrink-0 items-center px-3.5 text-2xs whitespace-nowrap text-muted-foreground'>
                        최근 {DEFAULT_REQUEST_DAYS}일
                    </span>
                )}
            </FilterBar>
            <ResourceTable
                pathname={pathname}
                query={NO_CONDITIONS}
                label='요청 기록'
                columns={REQUEST_LOG_COLUMNS}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => String(id)}
                getRowName={({ method, path }) => `${method} ${path}`}
                empty={{ title: '이 기간의 요청이 없습니다', icon: <ScrollText /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
            {bottomSlot
                ? createPortal(
                      <ListFooter pathname={pathname} query={address} pagination={data?.pagination} hasFailed={isError} note='90일 동안 보관' />,
                      bottomSlot,
                  )
                : null}
        </>
    )
}
