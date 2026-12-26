import { queryOptions } from '@tanstack/react-query'
import { aiCoachSchema, aiCompareSchema, type AiCompareTarget, aiShareSettingSchema } from '@entities/rbms/ai-play/ai-play.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const AI_SHARE_SETTING_API_PATH = '/fe/me/traces/sharing'

export const createAiPlayApiPath = (scoreId: string, feature: 'coach' | 'compare') => `/fe/me/ai/plays/${encodeURIComponent(scoreId)}/${feature}`

export const aiCoachQueryOptions = (scoreId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: [...RBMS_QUERY_KEY.AI.COACH, scoreId],
        queryFn: () => request(createAiPlayApiPath(scoreId, 'coach'), createApiDataSchema(aiCoachSchema)),
    })

export const aiCompareQueryOptions = (scoreId: string, target: AiCompareTarget, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: [...RBMS_QUERY_KEY.AI.COMPARE, scoreId, target],
        queryFn: () => request(createAiPlayApiPath(scoreId, 'compare'), createApiDataSchema(aiCompareSchema), target),
    })

export const aiShareSettingQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.SHARING,
        queryFn: () => request(AI_SHARE_SETTING_API_PATH, createApiDataSchema(aiShareSettingSchema)),
    })
