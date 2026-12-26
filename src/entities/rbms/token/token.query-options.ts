import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiTokenSchema } from '@entities/rbms/token/token.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const TOKEN_API_PATH = '/fe/tokens'

export const apiTokensQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.TOKEN.LIST,
        queryFn: () => request(TOKEN_API_PATH, createApiDataSchema(z.array(apiTokenSchema))),
    })
