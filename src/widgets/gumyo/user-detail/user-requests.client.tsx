'use client'

import { ScrollText } from 'lucide-react'
import type { FC } from 'react'
import { createPortal } from 'react-dom'
import type { RequestLogListQuery } from '@entities/gumyo/request-log/request-log.api'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { REQUEST_LOG_COLUMNS } from '@features/gumyo/request-table/request-columns'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import { useConsoleList } from '@shared/gumyo/hooks/use-console-list'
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
    const { footer, table } = useConsoleList(requestLogListQueryOptions(query), { pathname, query: address })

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
                {...table}
                pathname={pathname}
                query={NO_CONDITIONS}
                label='요청 기록'
                columns={REQUEST_LOG_COLUMNS}
                getRowId={({ id }) => String(id)}
                getRowName={({ method, path }) => `${method} ${path}`}
                empty={{ title: '이 기간의 요청이 없습니다', icon: <ScrollText /> }}
            />
            {bottomSlot ? createPortal(<ListFooter {...footer} note='90일 동안 보관' />, bottomSlot) : null}
        </>
    )
}
