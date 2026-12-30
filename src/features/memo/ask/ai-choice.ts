import type { AiProviderName } from '@entities/ai/ai.type'

/** Who answers: a model that the hub reaches with the key of the user, or one on this computer. */
export type AiChoice = { provider: AiProviderName; modelId: string } | { provider: typeof LOCAL_PROVIDER; modelId: string }

export type AiChoiceOption = { key: string; label: string; choice: AiChoice }

export const LOCAL_PROVIDER = 'local'
export const AI_CHOICE_KEY = 'memo-ask-model'
export const AI_NAME = { anthropic: 'Claude', codex: 'Codex', openai: 'OpenAI', ollama: 'Ollama Cloud' } as const satisfies Record<
    AiProviderName,
    string
>

/** Writes a choice as one word for a select box and for the storage of the browser. */
export const toChoiceKey = ({ provider, modelId }: AiChoice) => `${provider}/${modelId}`
