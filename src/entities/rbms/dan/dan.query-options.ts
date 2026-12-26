import { queryOptions } from '@tanstack/react-query'
import { myDansSchema } from '@entities/rbms/dan/dan.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const myDansQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DAN.MINE,
        queryFn: () => request('/fe/me/dans', createApiDataSchema(myDansSchema)),
    })
