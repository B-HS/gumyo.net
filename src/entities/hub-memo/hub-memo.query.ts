import { queryOptions } from '@tanstack/react-query'
import { hubMemoApi } from '@entities/hub-memo/hub-memo.api'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { QUERY_KEY } from '@shared/query/query-key'

export const connectionsQueryOptions = (pageId: string) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_MEMO.CONNECTIONS_OF(pageId),
        queryFn: ({ signal }) => hubMemoApi.listConnections(pageId, signal),
        retry: false,
    })

/** `targets` come from `getTargetId`. */
export const connectedPagesQueryOptions = (kind: ConnectionTarget['kind'], targets: readonly string[]) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_MEMO.CONNECTED_PAGES(kind, targets),
        queryFn: ({ signal }) => (targets.length === 0 ? [] : hubMemoApi.findConnectedPages(kind, targets, signal)),
        retry: false,
    })

export const foundPagesQueryOptions = (words: string) =>
    queryOptions({ queryKey: QUERY_KEY.HUB_MEMO.FOUND(words), queryFn: ({ signal }) => hubMemoApi.findPages(words, signal), retry: false })
