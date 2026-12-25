import { queryOptions, skipToken } from '@tanstack/react-query'
import { getAiModels, getAiProviders } from '@entities/ai/ai.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

/** @param request - the server passes `fetchAsViewer` to fill the first screen */
export const aiProvidersQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.AI.PROVIDERS,
        queryFn: () => getAiProviders(request),
        retry: false,
    })

/**
 * Reads the models of a provider. Nothing is requested until the provider is known.
 * @param request - the server passes `fetchAsViewer` to fill the first screen
 */
export const aiModelsQueryOptions = (provider?: string, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.AI.MODELS(provider ?? ''),
        queryFn: provider ? () => getAiModels(provider, request) : skipToken,
        retry: false,
    })
