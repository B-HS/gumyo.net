import 'server-only'
import { and, eq } from 'drizzle-orm'
import { createAiError, listProviderModels } from '@entities/trip/ai/ai.provider'
import type { AiKeyStatus, AiModel } from '@entities/trip/ai/ai.type'
import { AI_MODEL_CACHE_TTL_MS, type AiProvider } from '@shared/trip/constants/ai'
import { decryptSecret, encryptSecret } from '@shared/trip/server/crypto'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { tripAiKey } from '@shared/trip/server/db/schema/ai'

type ModelCacheEntry = { iv: string; expiresAt: number; models: AiModel[] }

const modelCache = new Map<string, ModelCacheEntry>()

const isKeyOf = (userId: string, provider: AiProvider) => and(eq(tripAiKey.userId, userId), eq(tripAiKey.provider, provider))

const findEncryptedKey = async (userId: string, provider: AiProvider) => {
    const [row] = await getDb()
        .select({ ciphertext: tripAiKey.ciphertext, iv: tripAiKey.iv, tag: tripAiKey.tag })
        .from(tripAiKey)
        .where(isKeyOf(userId, provider))
    if (!row) throw createAiError('AI_KEY_REQUIRED')
    return row
}

/** Returns the key itself. It is only for the call to the provider and must not reach a response or the log. */
export const getAiKeySecret = async (userId: string, provider: AiProvider) => decryptSecret(await findEncryptedKey(userId, provider))

export const listAiKeys = (userId: string): Promise<AiKeyStatus[]> =>
    readForRender(async () =>
        getDb().select({ provider: tripAiKey.provider, hint: tripAiKey.hint }).from(tripAiKey).where(eq(tripAiKey.userId, userId)),
    )

export const saveAiKey = async (userId: string, provider: AiProvider, secret: string): Promise<AiKeyStatus> => {
    const encrypted = encryptSecret(secret)
    await getDb()
        .insert(tripAiKey)
        .values({ userId, provider, ...encrypted })
        .onDuplicateKeyUpdate({ set: { ...encrypted, updatedAt: new Date() } })
    return { provider, hint: encrypted.hint }
}

export const deleteAiKey = async (userId: string, provider: AiProvider) => {
    await getDb().delete(tripAiKey).where(isKeyOf(userId, provider))
    modelCache.delete(`${userId}:${provider}`)
}

/**
 * Lists the models that the saved key can use and remembers them for ten minutes.
 * The `iv` changes with every saved key, so the models of an old key are never returned, even when another copy of this module saved the new one.
 */
export const listAiModels = async (userId: string, provider: AiProvider, { isRefresh = false }: { isRefresh?: boolean } = {}) => {
    const encrypted = await findEncryptedKey(userId, provider)
    const cacheKey = `${userId}:${provider}`
    const cached = modelCache.get(cacheKey)
    if (!isRefresh && cached?.iv === encrypted.iv && cached.expiresAt > Date.now()) return cached.models

    const models = await listProviderModels(provider, decryptSecret(encrypted))
    modelCache.set(cacheKey, { iv: encrypted.iv, models, expiresAt: Date.now() + AI_MODEL_CACHE_TTL_MS })
    return models
}
