import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { webhookApi } from '@entities/memo/webhook/webhook.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FIRST_CURSOR = ''

export const webhooksQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.WEBHOOKS, queryFn: ({ signal }) => webhookApi.list(signal), retry: false })

export const deliveriesQueryOptions = (webhookId: string) =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.DELIVERIES(webhookId),
        queryFn: ({ pageParam, signal }) => webhookApi.listDeliveries(webhookId, pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        retry: false,
    })
