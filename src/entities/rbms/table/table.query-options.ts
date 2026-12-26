import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { tableSchema } from '@entities/rbms/table/table.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const tablesQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.TABLE.LIST,
        queryFn: () => request('/tables', z.array(tableSchema)),
    })

export const tableQueryOptions = (tableId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.TABLE.DETAIL(tableId),
        queryFn: () => request(`/tables/${encodeURIComponent(tableId)}`, tableSchema),
    })
