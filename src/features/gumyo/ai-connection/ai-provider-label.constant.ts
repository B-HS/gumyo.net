import { AI_PROVIDER_NAMES, type AiProviderName } from '@entities/ai/ai.type'

export const AI_PROVIDER_LABEL = { codex: 'Codex', anthropic: 'Anthropic', ollama: 'Ollama' } as const satisfies Record<AiProviderName, string>

export const AI_PROVIDER_OPTIONS = AI_PROVIDER_NAMES.map((provider) => ({ value: provider, label: AI_PROVIDER_LABEL[provider] }))
