'use client'

import { refreshAiModels } from '@entities/ai/ai.api'
import { getAiFailureMessage } from '@entities/rirekisyo/ai/get-ai-failure-message'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { QUERY_KEY } from '@shared/query/query-key'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

/** Asks a provider for its models again and tells the visitor in Japanese. */
export const useRefreshModels = (provider: string) =>
    useToastMutation({
        mutationFn: () => refreshAiModels(provider),
        invalidate: [QUERY_KEY.AI.MODELS(provider)],
        successMessage: RIREKISYO_MESSAGES.ai.modelsRefreshed,
        toErrorMessage: getAiFailureMessage,
    })
