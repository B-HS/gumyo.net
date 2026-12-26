import { queryOptions } from '@tanstack/react-query'
import { leaderboardPlayerSchema, type PlayerLeaderboardParams } from '@entities/rbms/leaderboard/leaderboard.schema'
import { createApiPageSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const playerLeaderboardQueryOptions = (params: PlayerLeaderboardParams, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.LEADERBOARD.PLAYERS(params),
        queryFn: () => request('/fe/leaderboards/players', createApiPageSchema(leaderboardPlayerSchema), params),
    })
