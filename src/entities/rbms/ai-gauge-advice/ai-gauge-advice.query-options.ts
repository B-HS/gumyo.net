import { queryOptions } from '@tanstack/react-query'
import { aiGaugeAdviceSchema } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_GAUGE_ADVICE_API_PATH = '/fe/me/ai/gauge-advice'

export const aiGaugeAdviceQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.GAUGE_ADVICE,
        queryFn: () => request(AI_GAUGE_ADVICE_API_PATH, createApiDataSchema(aiGaugeAdviceSchema)),
    })
