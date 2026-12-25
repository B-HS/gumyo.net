import { queryOptions } from '@tanstack/react-query'
import { type MessageFollowListQuery, messageFollowPageApiSchema } from '@entities/gumyo/message-follow/message-follow.schema'
import { fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const FOLLOWS_PATH = '/api/blog/admin/follows'

export const messageFollowListQueryOptions = (query: MessageFollowListQuery, request: HubRequest = fetchHub) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.FOLLOWS.LIST(query),
        queryFn: () => request(FOLLOWS_PATH, messageFollowPageApiSchema, query),
    })
