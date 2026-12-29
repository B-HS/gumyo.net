import { queryOptions } from '@tanstack/react-query'
import { connectionApi } from '@entities/memo/connection/connection.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export const connectionsQueryOptions = (pageId: string) =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.CONNECTIONS_OF(pageId), queryFn: ({ signal }) => connectionApi.list(pageId, signal), retry: false })

/** `uids` are those of the events on the screen. */
export const connectedPagesQueryOptions = (uids: readonly string[]) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.CONNECTED_PAGES('event', uids),
        queryFn: ({ signal }) => (uids.length === 0 ? [] : connectionApi.findPages('event', uids, signal)),
        retry: false,
    })
