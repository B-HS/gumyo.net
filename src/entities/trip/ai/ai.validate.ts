import { z } from 'zod'
import {
    AI_JOB_KINDS,
    AI_JOB_STATUSES,
    AI_MAX_MODEL_LENGTH,
    AI_MAX_PROMPT_LENGTH,
    AI_MESSAGE_ROLES,
    AI_PROPOSAL_STATUSES,
    AI_PROVIDERS,
    AI_REASONING_EFFORTS,
} from '@shared/trip/constants/ai'
import type { MessageKey } from '@shared/trip/lib/message-key'

export const AI_KEY_MIN_LENGTH = 8
const AI_KEY_MAX_LENGTH = 500
const PROPOSAL_MAX_CHANGES = 100
const TIME_LABEL_MAX_LENGTH = 40
const TITLE_MAX_LENGTH = 200
const NOTE_MAX_LENGTH = 300

/** The codes that a failed job may keep, with the sentence for each. Text from the provider or the database is never stored. */
export const AI_JOB_ERROR_MESSAGE = {
    AI_KEY_REQUIRED: 'error.aiKeyRequired',
    AI_KEY_REJECTED: 'error.aiKeyRejected',
    AI_MODEL_NOT_FOUND: 'error.aiModelNotFound',
    AI_PROVIDER_UNAVAILABLE: 'error.aiProviderUnavailable',
    AI_PROVIDER_TIMEOUT: 'error.aiProviderUnavailable',
    AI_PROPOSAL_UNREADABLE: 'error.aiProposalUnreadable',
    AI_JOB_FAILED: 'error.aiJobFailed',
} as const satisfies Record<string, MessageKey>

/** Reads a stored code. Old rows hold raw error text, which becomes the general code. */
export const aiJobErrorCodeSchema = z
    .enum([
        'AI_KEY_REQUIRED',
        'AI_KEY_REJECTED',
        'AI_MODEL_NOT_FOUND',
        'AI_PROVIDER_UNAVAILABLE',
        'AI_PROVIDER_TIMEOUT',
        'AI_PROPOSAL_UNREADABLE',
        'AI_JOB_FAILED',
    ])
    .catch('AI_JOB_FAILED')

export const aiProviderSchema = z.enum(AI_PROVIDERS)
export const aiReasoningEffortSchema = z.enum(AI_REASONING_EFFORTS)

export const aiKeyInputSchema = z.object({ provider: aiProviderSchema, key: z.string().trim().min(AI_KEY_MIN_LENGTH).max(AI_KEY_MAX_LENGTH) })

export const aiJobInputSchema = z.object({
    tripId: z.uuid(),
    conversationId: z.uuid().optional(),
    provider: aiProviderSchema,
    model: z.string().trim().min(1).max(AI_MAX_MODEL_LENGTH),
    reasoningEffort: aiReasoningEffortSchema.nullable().optional(),
    prompt: z.string().trim().min(1).max(AI_MAX_PROMPT_LENGTH),
    kind: z.enum(AI_JOB_KINDS).default('question'),
})

export const aiProposalDecisionSchema = z.object({ proposalId: z.uuid(), decision: z.enum(['approve', 'reject']) })

const looseText = (maxLength: number) =>
    z
        .string()
        .trim()
        .min(1)
        .transform((value) => value.slice(0, maxLength))
        .optional()
        .catch(undefined)

export const aiProposalChangeSchema = z.object({
    operation: z.enum(['add', 'update', 'delete']),
    dayIndex: z.int().min(0),
    itemId: z.string().optional().catch(undefined),
    timeLabel: looseText(TIME_LABEL_MAX_LENGTH),
    title: looseText(TITLE_MAX_LENGTH),
    note: z
        .string()
        .transform((value) => value.slice(0, NOTE_MAX_LENGTH))
        .nullable()
        .optional()
        .catch(undefined),
    kindId: z.string().optional().catch(undefined),
})

export const aiProposalChangeListSchema = z.array(aiProposalChangeSchema)

const isApplicableChange = ({ operation, itemId, timeLabel, title, kindId }: z.output<typeof aiProposalChangeSchema>) =>
    operation === 'add' ? timeLabel !== undefined && title !== undefined && kindId !== undefined : itemId !== undefined

export const aiProposalAnswerSchema = z.object({ changes: z.array(aiProposalChangeSchema.refine(isApplicableChange)).max(PROPOSAL_MAX_CHANGES) })

export const aiModelSchema = z.object({
    id: z.string(),
    displayName: z.string(),
    provider: aiProviderSchema,
    reasoningEfforts: z.array(aiReasoningEffortSchema),
})

export const aiMessageSchema = z.object({
    id: z.string(),
    role: z.enum(AI_MESSAGE_ROLES),
    content: z.string(),
    jobId: z.string().nullable(),
    createdAt: z.string(),
})

export const aiJobSchema = z.object({
    id: z.string(),
    userMessageId: z.string(),
    kind: z.enum(AI_JOB_KINDS),
    status: z.enum(AI_JOB_STATUSES),
    errorCode: aiJobErrorCodeSchema.nullable(),
    proposalId: z.string().nullable(),
    createdAt: z.string(),
})

export const aiProposalSchema = z.object({
    id: z.string(),
    jobId: z.string(),
    tripId: z.string(),
    status: z.enum(AI_PROPOSAL_STATUSES),
    changes: aiProposalChangeListSchema,
})

export const aiConversationSchema = z.object({
    id: z.string(),
    tripId: z.string(),
    messages: z.array(aiMessageSchema),
    jobs: z.array(aiJobSchema),
    proposals: z.array(aiProposalSchema),
})
