'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import type { FC } from 'react'
import { weatherRequestListQueryOptions } from '@entities/gumyo/weather/weather.query'
import type { WeatherRequest, WeatherRequestListQuery } from '@entities/gumyo/weather/weather.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createRequestPathColumn, REQUEST_COLUMN } from '@features/gumyo/request-table/request-columns'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { RequestLogToolbar, type RequestLogToolbarProps } from '@widgets/gumyo/request-log-list/request-log-toolbar.client'

type WeatherLogListProps = Pick<RequestLogToolbarProps, 'canListUsers' | 'canOpenUsers'> & { query: WeatherRequestListQuery }

const PATHNAME = '/admin/weather/logs'
const UNKNOWN_KEY_TEXT = '고른 키'
const CODE_CLASS_NAME = 'font-mono text-2xs tabular-nums'

const COLUMNS: readonly ResourceTableColumn<WeatherRequest>[] = [
    REQUEST_COLUMN.createdAt,
    createRequestPathColumn(({ endpoint }) => endpoint),
    {
        key: 'grid',
        label: '격자',
        className: `${CODE_CLASS_NAME} whitespace-nowrap`,
        render: ({ nx, ny }) => (nx === null || ny === null ? null : `${nx}, ${ny}`),
    },
    REQUEST_COLUMN.statusCode,
    REQUEST_COLUMN.durationMs,
    REQUEST_COLUMN.errorCode,
    {
        key: 'keyName',
        label: '키 이름',
        render: ({ keyName }) =>
            keyName ? (
                <span title={keyName} className='block max-w-40 truncate leading-normal'>
                    {keyName}
                </span>
            ) : null,
    },
]

const SENDER_COLUMNS: readonly ResourceTableColumn<WeatherRequest>[] = [
    { key: 'user', label: '소유자', render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers /> },
    { key: 'ip', label: 'IP', className: CODE_CLASS_NAME, render: ({ ip }) => ip },
]

export const WeatherLogList: FC<WeatherLogListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...weatherRequestListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })

    const address = { pathname: PATHNAME, query }
    const keyName = isPlaceholderData ? null : data?.data[0]?.keyName

    return (
        <ConsolePage
            title='날씨 요청 기록'
            scrollKey={createListSearch(query)}
            toolbar={
                <RequestLogToolbar
                    {...address}
                    label='날씨 요청 기록'
                    pathParam='q'
                    conditions={query.keyId === undefined ? [] : [{ name: '키', value: keyName ?? UNKNOWN_KEY_TEXT, params: ['keyId'] }]}
                    canListUsers={canListUsers}
                    canOpenUsers={canOpenUsers}
                />
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} note='90일 동안 보관' />}>
            <ResourceTable
                {...address}
                label='날씨 요청 기록 목록'
                columns={canOpenUsers ? [...COLUMNS, ...SENDER_COLUMNS] : COLUMNS}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id.toString()}
                getRowName={({ endpoint }) => endpoint}
                empty={{ title: '날씨 요청 기록이 없습니다', icon: <ScrollText /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
