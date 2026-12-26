import { queryOptions } from '@tanstack/react-query'
import { aiReportSchema } from '@entities/rbms/ai-report/ai-report.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_REPORT_API_PATH = '/fe/me/ai/report'

export const aiReportQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.REPORT,
        queryFn: () => request(AI_REPORT_API_PATH, createApiDataSchema(aiReportSchema)),
    })
