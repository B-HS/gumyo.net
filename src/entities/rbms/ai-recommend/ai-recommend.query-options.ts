import { queryOptions } from '@tanstack/react-query'
import { aiPracticeFolderViewSchema, type AiPracticeSource, aiRecommendViewSchema } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_RECOMMEND_API_PATH = '/fe/me/ai/recommend'
export const AI_PRACTICE_FOLDER_API_PATH = '/fe/me/ai/practice-folder'

export const aiRecommendQueryOptions = (table?: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: [...RBMS_QUERY_KEY.AI.RECOMMEND, { table }],
        queryFn: () => request(AI_RECOMMEND_API_PATH, createApiDataSchema(aiRecommendViewSchema), { table }),
    })

export const aiPracticeFolderQueryOptions = (source: AiPracticeSource, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: [...RBMS_QUERY_KEY.AI.PRACTICE_FOLDER, source],
        queryFn: () => request(AI_PRACTICE_FOLDER_API_PATH, createApiDataSchema(aiPracticeFolderViewSchema), source),
    })
