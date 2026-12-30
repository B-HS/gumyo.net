import { z } from 'zod'
import type { ApiErrorDetails } from '@shared/api/api-error'

export const aiSessionMessageSchema = z.object({
    id: z.number(),
    role: z.enum(['user', 'assistant']),
    content: z.string(),
})

type AiSessionMessage = z.infer<typeof aiSessionMessageSchema>

export type AiChatTurn = Pick<AiSessionMessage, 'role' | 'content'>

export type AiChatStreamStatus = 'idle' | 'streaming' | 'error'

export const AI_CHAT_ERROR_CODE = {
    FAILED: 'AI_CHAT_FAILED',
    VALIDATION: 'VALIDATION_ERROR',
} as const

export type AiChatError = { code: string; message: string | null; details?: ApiErrorDetails }

export type MailContextState =
    | { kind: 'none' }
    | { kind: 'thread'; count: number }
    | { kind: 'domain'; domain: string; count: number }
    | { kind: 'folder'; folderName: string; count: number }
