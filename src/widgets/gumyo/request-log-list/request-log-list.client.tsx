'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { type FC, useState } from 'react'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import type { RequestLog } from '@entities/gumyo/request-log/request-log.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createRequestLogColumns } from '@features/gumyo/request-table/request-columns'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { REQUEST_LOG_LIST_PATH, type RequestLogListAddress } from '@widgets/gumyo/request-log-list/request-log-list-query'
import { RequestLogQuickView } from '@widgets/gumyo/request-log-list/request-log-quick-view.client'
import { RequestLogToolbar, type RequestLogToolbarProps } from '@widgets/gumyo/request-log-list/request-log-toolbar.client'

type RequestLogListProps = Pick<RequestLogToolbarProps, 'canListUsers' | 'canOpenUsers'> & { query: RequestLogListAddress }

export const RequestLogList: FC<RequestLogListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const [quickViewRequest, setQuickViewRequest] = useState<RequestLog | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...requestLogListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(REQUEST_LOG_LIST_PATH, query, { page }),
    })

    const address = { pathname: REQUEST_LOG_LIST_PATH, query }

    const handleQuickView = (request: RequestLog) => {
        setQuickViewRequest(request)
        setIsQuickViewOpen(true)
    }

    return (
        <>
            <ConsolePage
                title='API 요청 기록'
                scrollKey={createListSearch(query)}
                toolbar={
                    <RequestLogToolbar {...address} label='API 요청 기록' pathParam='path' canListUsers={canListUsers} canOpenUsers={canOpenUsers} />
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} note='90일 동안 보관' />}>
                <ResourceTable
                    {...address}
                    label='API 요청 기록 목록'
                    columns={createRequestLogColumns(canOpenUsers)}
                    rows={isPastEnd ? undefined : data?.data}
                    getRowId={({ id }) => id.toString()}
                    getRowName={({ method, path }) => `${method} ${path}`}
                    empty={{ title: '요청 기록이 없습니다', icon: <ScrollText /> }}
                    hasFailed={isError}
                    isRefreshing={isPlaceholderData}
                    onRetry={() => refetch()}
                    onQuickView={handleQuickView}
                />
            </ConsolePage>
            {quickViewRequest ? (
                <RequestLogQuickView
                    request={quickViewRequest}
                    canOpenUsers={canOpenUsers}
                    isOpen={isQuickViewOpen}
                    onOpenChange={setIsQuickViewOpen}
                />
            ) : null}
        </>
    )
}
