import { queryOptions } from '@tanstack/react-query'
import { trainingChartDetailSchema, trainingChartListSchema, trainingRemovalSchema } from '@entities/rbms/ai-training/ai-training.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_TRAINING_API_PATH = '/fe/me/ai/training-charts'

export const createAiTrainingApiPath = (chartId: string) => `${AI_TRAINING_API_PATH}/${encodeURIComponent(chartId)}`

export const aiTrainingChartsQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.TRAINING_LIST,
        queryFn: () => request(AI_TRAINING_API_PATH, createApiDataSchema(trainingChartListSchema)),
    })

export const aiTrainingChartQueryOptions = (chartId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.TRAINING_DETAIL(chartId),
        queryFn: () => request(createAiTrainingApiPath(chartId), createApiDataSchema(trainingChartDetailSchema)),
    })

/** Reads what deleting a chart takes away and leaves. It is counted anew each time. */
export const aiTrainingRemovalQueryOptions = (chartId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.TRAINING_REMOVAL(chartId),
        queryFn: () => request(`${createAiTrainingApiPath(chartId)}/removal`, createApiDataSchema(trainingRemovalSchema)),
        staleTime: 0,
        gcTime: 0,
    })
