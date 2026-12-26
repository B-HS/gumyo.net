import { queryOptions } from '@tanstack/react-query'
import { accountConnectionSchema } from '@entities/rbms/account/account.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const ACCOUNT_API_PATH = '/fe/account'

export const accountQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.ACCOUNT.ALL,
        queryFn: () => request(ACCOUNT_API_PATH, createApiDataSchema(accountConnectionSchema)),
    })
