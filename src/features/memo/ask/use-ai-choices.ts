'use client'

import { useQueries, useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { LOCAL_MODEL_KEY, readLocalModel } from '@entities/memo/ask/local-model'
import { AI_CHOICE_KEY, AI_NAME, type AiChoice, type AiChoiceOption, LOCAL_PROVIDER, toChoiceKey } from '@features/memo/ask/ai-choice'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'

const createOption = (choice: AiChoice, provider: string, model: string): AiChoiceOption => ({
    key: toChoiceKey(choice),
    label: `${provider} · ${model}`,
    choice,
})

/** The models that the user can ask, and the chosen one, which this browser remembers. */
export const useAiChoices = () => {
    const t = useTranslations('memo')
    const storedKey = useStoredValue(AI_CHOICE_KEY)
    const localModel = readLocalModel(useStoredValue(LOCAL_MODEL_KEY))
    const { data: connections, isError } = useQuery(aiProvidersQueryOptions())

    const providers = (connections ?? []).filter(({ status }) => status === 'active').map(({ provider }) => provider)
    const models = useQueries({ queries: providers.map((provider) => aiModelsQueryOptions(provider)) })

    const options = [
        ...providers.flatMap((provider, index) =>
            (models[index]?.data ?? []).map(({ modelId, displayName }) => createOption({ provider, modelId }, AI_NAME[provider], displayName)),
        ),
        ...(localModel === null ? [] : [createOption({ provider: LOCAL_PROVIDER, modelId: localModel.modelId }, t('aiLocal'), localModel.modelId)]),
    ]

    return {
        options,
        chosen: options.find(({ key }) => key === storedKey) ?? options[0] ?? null,
        isLoading: (connections === undefined && !isError) || models.some(({ isPending }) => isPending),
        /** Whether there is anything to ask at all. Models that could not be listed do not count. */
        hasAny: providers.length > 0 || localModel !== null,
        choose: (key: string) => writeStoredValue(AI_CHOICE_KEY, key),
    }
}
