'use client'

import { ScrollText } from 'lucide-react'
import { type FC, useState } from 'react'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import type { RequestLog } from '@entities/gumyo/request-log/request-log.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createRequestLogColumns } from '@features/gumyo/request-table/request-columns'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import { useConsoleList } from '@shared/gumyo/hooks/use-console-list'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { REQUEST_LOG_LIST_PATH, type RequestLogListAddress } from '@widgets/gumyo/request-log-list/request-log-list-query'
import { RequestLogQuickView } from '@widgets/gumyo/request-log-list/request-log-quick-view.client'
import { RequestLogToolbar, type RequestLogToolbarProps } from '@widgets/gumyo/request-log-list/request-log-toolbar.client'

type RequestLogListProps = Pick<RequestLogToolbarProps, 'canListUsers' | 'canOpenUsers'> & { query: RequestLogListAddress }

export const RequestLogList: FC<RequestLogListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const [quickViewRequest, setQuickViewRequest] = useState<RequestLog | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)

    const address = { pathname: REQUEST_LOG_LIST_PATH, query }
    const { footer, table } = useConsoleList(requestLogListQueryOptions(query), address)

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
                bottom={<ListFooter {...footer} note='90일 동안 보관' />}>
                <ResourceTable
                    {...table}
                    label='API 요청 기록 목록'
                    columns={createRequestLogColumns(canOpenUsers)}
                    getRowId={({ id }) => id.toString()}
                    getRowName={({ method, path }) => `${method} ${path}`}
                    empty={{ title: '요청 기록이 없습니다', icon: <ScrollText /> }}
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
