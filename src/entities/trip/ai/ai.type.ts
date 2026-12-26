import type { z } from 'zod'
import type {
    aiConversationSchema,
    aiJobInputSchema,
    aiJobSchema,
    aiKeyInputSchema,
    aiKeyStatusSchema,
    aiMessageSchema,
    aiModelSchema,
    aiProposalChangeSchema,
    aiProposalDecisionSchema,
    aiProposalSchema,
} from '@entities/trip/ai/ai.validate'

export type AiKeyStatus = z.infer<typeof aiKeyStatusSchema>
export type AiModel = z.infer<typeof aiModelSchema>
export type AiMessage = z.infer<typeof aiMessageSchema>
export type AiJob = z.infer<typeof aiJobSchema>
export type AiProposalChange = z.infer<typeof aiProposalChangeSchema>
export type AiProposal = z.infer<typeof aiProposalSchema>
export type AiConversation = z.infer<typeof aiConversationSchema>
export type AiKeyInput = z.input<typeof aiKeyInputSchema>
export type AiJobInput = z.input<typeof aiJobInputSchema>
export type AiProposalDecision = z.infer<typeof aiProposalDecisionSchema>['decision']
