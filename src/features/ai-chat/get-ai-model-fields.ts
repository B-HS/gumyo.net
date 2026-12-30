import type { AiModel, AiProvider } from '@entities/ai/ai.type'
import type { AiChatModelField } from '@features/ai-chat/ai-chat-model-bar'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'

const LABEL_BY_PROVIDER = new Map<string, string>(Object.entries(AI_PROVIDER_LABEL))

type AiModelChoice = {
    providers: readonly Pick<AiProvider, 'provider' | 'displayName'>[]
    provider: string
    models: readonly AiModel[]
    modelId: string
    isLoadingModels: boolean
    labels: { provider: string; model: string; loading: string; modelSearch?: string }
    onProviderChange: (provider: string) => void
    onModelChange: (modelId: string) => void
}

/** Select boxes for the provider and its model. A single provider needs no box, and neither do models that could not be read. */
export const getAiModelFields = ({
    providers,
    provider,
    models,
    modelId,
    isLoadingModels,
    labels,
    onProviderChange,
    onModelChange,
}: AiModelChoice): AiChatModelField[] => {
    const hasModels = models.length > 0
    const providerField: AiChatModelField = {
        id: 'provider',
        label: labels.provider,
        value: provider,
        options: providers.map(({ provider: value, displayName }) => ({ value, label: LABEL_BY_PROVIDER.get(value) ?? displayName })),
        onValueChange: onProviderChange,
    }
    const modelField: AiChatModelField = {
        id: 'model',
        label: labels.model,
        value: modelId,
        options: models.map(({ modelId: value, displayName }) => ({ value, label: displayName })),
        placeholder: hasModels ? undefined : labels.loading,
        isDisabled: !hasModels,
        searchPlaceholder: labels.modelSearch,
        onValueChange: onModelChange,
    }

    return [...(providers.length > 1 ? [providerField] : []), ...(hasModels || isLoadingModels ? [modelField] : [])]
}
