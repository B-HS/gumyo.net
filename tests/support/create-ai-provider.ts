import type { AiProvider, AiProviderName } from '@entities/ai/ai.type'

/** A connection that works. */
export const createAiProvider = (provider: AiProviderName, changes: Partial<AiProvider> = {}): AiProvider => ({
    id: 1,
    provider,
    authType: 'apikey',
    status: 'active',
    statusDetail: null,
    displayName: provider,
    lastUsedAt: null,
    lastRefreshedAt: null,
    modelsFetchedAt: null,
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: null,
    ...changes,
})
