import { queryOptions } from '@tanstack/react-query'
import { activitySchema } from '@entities/rbms/activity/activity.schema'
import {
    playerPlayDaysSchema,
    playerProfileSchema,
    playerRatingSchema,
    type PlayerRecentParams,
    playerStatsSchema,
} from '@entities/rbms/player/player.schema'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const playerQueryOptions = (playerId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.PLAYER.PROFILE(playerId),
        queryFn: () => request(`/players/${encodeURIComponent(playerId)}`, playerProfileSchema),
    })

export const playerRecentQueryOptions = (playerId: string, params: PlayerRecentParams, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.PLAYER.RECENT(playerId, params),
        queryFn: () => request(`/fe/players/${encodeURIComponent(playerId)}/recent`, createApiPageSchema(activitySchema), params),
    })

export const playerStatsQueryOptions = (playerId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.PLAYER.STATS(playerId),
        queryFn: () => request(`/fe/players/${encodeURIComponent(playerId)}/stats`, createApiDataSchema(playerStatsSchema)),
    })

export const playerRatingQueryOptions = (playerId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.PLAYER.RATING(playerId),
        queryFn: () => request(`/fe/players/${encodeURIComponent(playerId)}/rating`, createApiDataSchema(playerRatingSchema)),
    })

export const playerPlayDaysQueryOptions = (playerId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.PLAYER.PLAY_DAYS(playerId),
        queryFn: () => request(`/fe/players/${encodeURIComponent(playerId)}/play-days`, createApiDataSchema(playerPlayDaysSchema)),
    })
