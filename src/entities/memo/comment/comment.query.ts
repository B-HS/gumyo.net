import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { commentApi } from '@entities/memo/comment/comment.api'
import type { ThreadState } from '@entities/memo/comment/comment.schema'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FIRST_CURSOR = ''
const BACK_MS = 60_000

/** The hub tells an open page of every change. What it told while the tab was in the background is made up for when the user is back. */
export const threadsQueryOptions = (pageId: string, state: ThreadState) =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.THREADS_OF(pageId, state),
        queryFn: ({ pageParam, signal }) => commentApi.list(pageId, state, pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        retry: false,
        staleTime: BACK_MS,
        refetchOnWindowFocus: true,
    })

export const threadQueryOptions = (threadId: string) =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.THREAD(threadId), queryFn: ({ signal }) => commentApi.read(threadId, signal), retry: false, gcTime: 0 })
