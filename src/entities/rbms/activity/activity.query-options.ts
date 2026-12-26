import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { activitySchema } from '@entities/rbms/activity/activity.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const recentActivityQueryOptions = (limit: number, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.ACTIVITY.RECENT(limit),
        queryFn: () => request('/fe/activity/recent', createApiDataSchema(z.array(activitySchema)), { limit }),
    })
