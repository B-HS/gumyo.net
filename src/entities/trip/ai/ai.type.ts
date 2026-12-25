import type { z } from 'zod'
import type {
    aiConversationSchema,
    aiJobErrorCodeSchema,
    aiJobInputSchema,
    aiJobSchema,
    aiKeyInputSchema,
    aiMessageSchema,
    aiModelSchema,
    aiProposalChangeSchema,
    aiProposalDecisionSchema,
    aiProposalSchema,
} from '@entities/trip/ai/ai.validate'
import type { tripAiKey } from '@shared/trip/server/db/schema/ai'

export type AiKeyStatus = Pick<typeof tripAiKey.$inferSelect, 'provider' | 'hint'>
export type AiModel = z.infer<typeof aiModelSchema>
export type AiMessage = z.infer<typeof aiMessageSchema>
export type AiJob = z.infer<typeof aiJobSchema>
export type AiJobErrorCode = z.infer<typeof aiJobErrorCodeSchema>
export type AiProposalChange = z.infer<typeof aiProposalChangeSchema>
export type AiProposal = z.infer<typeof aiProposalSchema>
export type AiConversation = z.infer<typeof aiConversationSchema>
export type AiKeyInput = z.input<typeof aiKeyInputSchema>
export type AiJobInput = z.input<typeof aiJobInputSchema>
export type AiJobValues = z.output<typeof aiJobInputSchema>
export type AiProposalDecision = z.infer<typeof aiProposalDecisionSchema>['decision']
export type AiTokenUsage = { inputTokens: number; outputTokens: number }
