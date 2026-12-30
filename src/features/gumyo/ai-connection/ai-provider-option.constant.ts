import { AI_PROVIDER_NAMES } from '@entities/ai/ai.type'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'

export const AI_PROVIDER_OPTIONS = AI_PROVIDER_NAMES.map((provider) => ({ value: provider, label: AI_PROVIDER_LABEL[provider] }))
