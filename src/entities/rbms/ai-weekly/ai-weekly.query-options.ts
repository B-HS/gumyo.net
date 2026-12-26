import { queryOptions } from '@tanstack/react-query'
import { aiWeeklySchema } from '@entities/rbms/ai-weekly/ai-weekly.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_WEEKLY_API_PATH = '/fe/me/ai/weekly'

/** Reads one week, named by its first day such as `2026-10-05`, or the current week. */
export const aiWeeklyQueryOptions = (week?: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: [...RBMS_QUERY_KEY.AI.WEEKLY, { week }],
        queryFn: () => request(AI_WEEKLY_API_PATH, createApiDataSchema(aiWeeklySchema), { week }),
    })
