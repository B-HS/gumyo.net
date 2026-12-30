import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** Where the hub looks for an answer. Without anything, that is every memo. */
export const askScopeSchema = z.object({ pageIds: z.array(z.string()).readonly().optional(), filter: z.unknown().optional() })

/** A conversation about one's own memos. */
export const askSchema = z.object({
    id: z.string(),
    /** The hub takes the first question when nobody has given a name. */
    title: z.string().nullable(),
    scope: askScopeSchema.nullable(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

/** A part of a memo that an answer is from. */
export const askSourceSchema = z.object({
    number: countSchema,
    pageId: z.string(),
    /** `null` when the memo is gone or in the trash, and then the quote is as well. */
    pageTitle: z.string().nullable(),
    /** Where the part begins. */
    blockId: z.string().nullable(),
    /** The beginning of the part. */
    quote: z.string().nullable(),
})

/** How much of the memos an answer is from: parts found in many, one memo as a whole, or one that was too long to be read as a whole. */
const askCoverageSchema = z.enum(['found', 'whole', 'cut'])

export const askMessageSchema = z.object({
    id: z.string(),
    role: z.enum(['user', 'assistant']),
    content: z.string(),
    /** Only the parts that the answer names. */
    sources: z.array(askSourceSchema).readonly(),
    provider: z.string().nullable(),
    modelId: z.string().nullable(),
    /** Left out of questions and of answers from before the hub kept it. */
    usedVectors: z.boolean().optional(),
    coverage: askCoverageSchema.optional(),
    createdAt: isoDateStringSchema,
})

/** What an answer will be made from. */
export const askFoundSchema = z.object({
    /** Whether the hub also looked for the meaning, or for the words alone. */
    usedVectors: z.boolean(),
    coverage: askCoverageSchema.optional(),
    sources: z.array(askSourceSchema).readonly(),
})

/** What a model on this device needs for an answer. */
export const askPromptSchema = askFoundSchema.extend({
    system: z.string(),
    /** Empty when nothing was found, so that there is nothing to ask. */
    messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() })).readonly(),
})

/** How the memos are prepared for being found by their meaning. */
export const indexSettingsSchema = z.object({
    /** `null` while the user has not agreed to it. */
    indexer: z.enum(['server', 'device']).nullable(),
    pageCount: countSchema,
    indexedPageCount: countSchema,
    serverSeenAt: isoDateStringSchema.nullable(),
})

export type AskScope = z.output<typeof askScopeSchema>
export type Ask = z.output<typeof askSchema>
export type AskSource = z.output<typeof askSourceSchema>
export type AskMessage = z.output<typeof askMessageSchema>
export type AskFound = z.output<typeof askFoundSchema>
export type AskPrompt = z.output<typeof askPromptSchema>
export type IndexSettings = z.output<typeof indexSettingsSchema>
