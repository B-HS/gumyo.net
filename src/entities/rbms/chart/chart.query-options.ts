import { queryOptions } from '@tanstack/react-query'
import { chartLeaderboardSchema, type ChartLeaderboardParams, chartMetaSchema, type ChartSearchParams } from '@entities/rbms/chart/chart.schema'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const chartLeaderboardQueryOptions = (hash: string, params: ChartLeaderboardParams, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.CHART.LEADERBOARD(hash, params),
        queryFn: () => request(`/fe/charts/${encodeURIComponent(hash)}/leaderboard`, createApiDataSchema(chartLeaderboardSchema), params),
    })

export const chartSearchQueryOptions = (params: ChartSearchParams, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.CHART.SEARCH(params),
        queryFn: () => request('/fe/charts/search', createApiPageSchema(chartMetaSchema), params),
    })
