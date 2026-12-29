import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { historyApi } from '@entities/memo/history/history.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FIRST_CURSOR = ''

/** `leaveVersions` runs first, so that what was written just now is in the list too. */
export const memoHistoryQueryOptions = (pageId: string, leaveVersions: () => Promise<unknown>) =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.HISTORY(pageId),
        queryFn: async ({ pageParam, signal }) => {
            if (pageParam === FIRST_CURSOR) await leaveVersions()
            return historyApi.read(pageId, pageParam, signal)
        },
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        retry: false,
    })

/** A version never changes, apart from its name. */
export const memoVersionQueryOptions = (pageId: string, versionId: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.VERSION(pageId, versionId),
        queryFn: ({ signal }) => historyApi.readVersion(pageId, versionId, signal),
        staleTime: Infinity,
        retry: false,
    })
