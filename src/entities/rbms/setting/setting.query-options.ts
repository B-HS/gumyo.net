import { queryOptions } from '@tanstack/react-query'
import { settingBlobSchema, settingKeysSchema } from '@entities/rbms/setting/setting.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const settingKeysQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.SETTING.LIST,
        queryFn: async () => (await request('/fe/me/settings', createApiDataSchema(settingKeysSchema))).keys,
    })

export const settingQueryOptions = (playerId: string, key: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.SETTING.DETAIL(playerId, key),
        queryFn: () => request(`/players/${encodeURIComponent(playerId)}/settings/${encodeURIComponent(key)}`, settingBlobSchema),
    })
