import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { playerProfileSchema } from '@entities/rbms/player/player.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const rivalsSchema = z.array(playerProfileSchema)

export const createRivalsPath = (playerId: string) => `/players/${encodeURIComponent(playerId)}/rivals`

export const rivalsQueryOptions = (playerId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.PLAYER.RIVALS(playerId),
        queryFn: () => request(createRivalsPath(playerId), rivalsSchema),
    })
