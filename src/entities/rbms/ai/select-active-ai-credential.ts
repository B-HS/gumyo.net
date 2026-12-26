import type { AiCredential, AiProvider } from '@entities/rbms/ai/ai.schema'

/** Picks the key that the AI features run with, by the same rule as the server: the one of the chosen provider, or else the one registered first. */
export const selectActiveAiCredential = (credentials: readonly AiCredential[], defaultProvider: AiProvider | null) =>
    credentials.find(({ provider }) => provider === defaultProvider) ??
    credentials.toSorted((left, right) => left.created_at - right.created_at)[0] ??
    null
