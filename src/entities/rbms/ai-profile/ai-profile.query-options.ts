import { queryOptions } from '@tanstack/react-query'
import { aiProfileSchema } from '@entities/rbms/ai-profile/ai-profile.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

/** Reads the weakness profile. The server computes it from the analysed plays without the AI. */
export const aiProfileQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.AI.PROFILE,
        queryFn: () => request('/fe/me/ai/profile', createApiDataSchema(aiProfileSchema)),
    })
