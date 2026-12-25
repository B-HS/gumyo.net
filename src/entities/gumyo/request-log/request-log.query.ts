import { queryOptions } from '@tanstack/react-query'
import { getRequestLogs, type RequestLogListQuery } from '@entities/gumyo/request-log/request-log.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

export const requestLogListQueryOptions = (query: RequestLogListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.REQUEST_LOGS.LIST(query), queryFn: () => getRequestLogs(query, request) })
