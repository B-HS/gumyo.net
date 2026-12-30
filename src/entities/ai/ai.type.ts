import { z } from 'zod'

export type AiChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export const AI_PROVIDER_NAMES = ['codex', 'openai', 'anthropic', 'ollama'] as const

export const aiProviderNameSchema = z.enum(AI_PROVIDER_NAMES)

export type AiProviderName = z.infer<typeof aiProviderNameSchema>

/** Provider that a key is enough for. Codex takes the tokens of a ChatGPT login. */
export type AiKeyProviderName = Exclude<AiProviderName, 'codex'>

export const AI_CONNECTION_STATUSES = ['active', 'reauth_required', 'disabled'] as const

const aiConnectionStatusSchema = z.enum(AI_CONNECTION_STATUSES)

export type AiConnectionStatus = z.infer<typeof aiConnectionStatusSchema>

/** Status that people may set. Only the provider decides that a connection needs a new login. */
export type AiSwitchStatus = Exclude<AiConnectionStatus, 'reauth_required'>

type CodexCredentials = { accessToken: string; idToken?: string; refreshToken?: string; accountId?: string; lastRefresh?: string }

/** Credentials of a new connection. A connection to the same provider gets these instead of its old ones. */
export type AiConnectInput = { displayName?: string } & (
    { provider: 'codex'; credentials: CodexCredentials } | { provider: AiKeyProviderName; credentials: { apiKey: string } }
)

export type AiProviderChanges = { displayName?: string; status?: AiSwitchStatus }

export const aiProviderSchema = z.object({
    id: z.number(),
    provider: aiProviderNameSchema,
    authType: z.string(),
    status: aiConnectionStatusSchema,
    statusDetail: z.string().nullable(),
    displayName: z.string(),
    lastUsedAt: z.string().nullable(),
    lastRefreshedAt: z.string().nullable().default(null),
    modelsFetchedAt: z.string().nullable().default(null),
    createdAt: z.string(),
    updatedAt: z.string().nullable().default(null),
})

export type AiProvider = z.infer<typeof aiProviderSchema>

export const aiModelSchema = z.object({
    modelId: z.string(),
    displayName: z.string(),
})

export type AiModel = z.infer<typeof aiModelSchema>

/** A stored conversation without what was said in it. */
export const aiSessionSchema = z.object({
    id: z.string(),
    provider: aiProviderNameSchema,
    modelId: z.string(),
    title: z.string().nullable(),
    featureKey: z.string().nullable(),
    lastMessageAt: z.string().nullable(),
    createdAt: z.string(),
})

export type AiSession = z.infer<typeof aiSessionSchema>
