import { queryOptions } from '@tanstack/react-query'
import { statsSummarySchema } from '@entities/rbms/stats/stats.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const statsSummaryQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.STATS.SUMMARY,
        queryFn: () => request('/fe/stats/summary', createApiDataSchema(statsSummarySchema)),
    })
