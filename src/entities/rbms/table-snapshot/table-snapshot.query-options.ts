import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { tableSnapshotRecordsSchema, tableSnapshotSchema, tableSnapshotSummarySchema } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const tableSnapshotsQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.TABLE_SNAPSHOT.LIST,
        queryFn: () => request('/fe/tables', createApiDataSchema(z.array(tableSnapshotSummarySchema))),
    })

export const tableSnapshotQueryOptions = (tableId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.TABLE_SNAPSHOT.DETAIL(tableId),
        queryFn: () => request(`/fe/tables/${encodeURIComponent(tableId)}`, createApiDataSchema(tableSnapshotSchema)),
    })

/** Reads the best record of the signed-in player for every md5 of a table. */
export const tableSnapshotRecordsQueryOptions = (tableId: string, userId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.TABLE_SNAPSHOT.RECORDS(tableId, userId),
        queryFn: async () => {
            const { records } = await request(`/fe/tables/${encodeURIComponent(tableId)}/records`, createApiDataSchema(tableSnapshotRecordsSchema))
            return records
        },
    })
