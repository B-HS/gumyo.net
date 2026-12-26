import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import {
    aiCredentialSchema,
    aiModelSchema,
    aiOperatorLimitsSchema,
    type AiProvider,
    aiUsageSummarySchema,
    aiUserSettingSchema,
} from '@entities/rbms/ai/ai.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const MODEL_STALE_TIME_MS = 5 * 60 * 1000
const CREDENTIAL_API_PATH = '/fe/me/ai/credentials'

export const AI_SETTING_API_PATH = '/fe/me/ai/settings'
export const AI_OPERATOR_LIMITS_API_PATH = '/admin/ai/limits'

export const createAiCredentialApiPath = (provider: AiProvider) => `${CREDENTIAL_API_PATH}/${provider}`

export const aiCredentialsQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.CREDENTIALS,
        queryFn: () => request(CREDENTIAL_API_PATH, createApiDataSchema(z.array(aiCredentialSchema))),
    })

export const aiModelsQueryOptions = (provider: AiProvider, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.MODELS(provider),
        queryFn: () => request(`${createAiCredentialApiPath(provider)}/models`, createApiDataSchema(z.array(aiModelSchema))),
        staleTime: MODEL_STALE_TIME_MS,
        retry: false,
    })

export const aiUsageQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.USAGE,
        queryFn: () => request('/fe/me/ai/usage', createApiDataSchema(aiUsageSummarySchema)),
    })

export const aiUserSettingQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.SETTINGS,
        queryFn: () => request(AI_SETTING_API_PATH, createApiDataSchema(aiUserSettingSchema)),
    })

export const aiOperatorLimitsQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.ADMIN.AI_LIMITS,
        queryFn: () => request(AI_OPERATOR_LIMITS_API_PATH, createApiDataSchema(aiOperatorLimitsSchema)),
    })
