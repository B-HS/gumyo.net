import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { askApi, indexApi } from '@entities/memo/ask/ask.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FIRST_CURSOR = ''

export const asksQueryOptions = () =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.ASKS,
        queryFn: ({ pageParam, signal }) => askApi.list(pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        retry: false,
    })

export const askMessagesQueryOptions = (askId: string) =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.ASK_MESSAGES(askId), queryFn: ({ signal }) => askApi.listMessages(askId, signal), retry: false })

export const indexSettingsQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.INDEX, queryFn: ({ signal }) => indexApi.read(signal), retry: false })
