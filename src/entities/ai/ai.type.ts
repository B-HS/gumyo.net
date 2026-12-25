import { z } from 'zod'

export type AiChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

const aiProviderNameSchema = z.enum(['codex', 'anthropic', 'ollama'])

export type AiProviderName = z.infer<typeof aiProviderNameSchema>

const aiConnectionStatusSchema = z.enum(['active', 'reauth_required', 'disabled'])

export type AiConnectionStatus = z.infer<typeof aiConnectionStatusSchema>

export const aiProviderSchema = z.object({
    id: z.number(),
    provider: aiProviderNameSchema,
    authType: z.string(),
    status: aiConnectionStatusSchema,
    statusDetail: z.string().nullable(),
    displayName: z.string(),
    lastUsedAt: z.string().nullable(),
    createdAt: z.string(),
})

export type AiProvider = z.infer<typeof aiProviderSchema>

export const aiModelSchema = z.object({
    modelId: z.string(),
    displayName: z.string(),
})

export type AiModel = z.infer<typeof aiModelSchema>
