import { z } from 'zod'
import { memoPersonSchema } from '@entities/memo/access/access.schema'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** What was chosen in a text. The places are relative positions of Yjs in base64, and the quote is there to find them again. */
const anchorSchema = z.object({ quote: z.string(), start: z.string().nullish(), end: z.string().nullish() })

/** `null` stands for somebody whose account is gone. */
const authorSchema = memoPersonSchema.nullable()

const reactionSchema = z.object({ emoji: z.string(), people: z.array(authorSchema) })

const commentSchema = z.object({
    id: z.string(),
    author: authorSchema,
    text: z.string(),
    reactions: z.array(reactionSchema),
    editedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

const suggestionSchema = z.object({
    type: z.enum(['edit', 'insert', 'delete']),
    text: z.string().nullish(),
    markdown: z.string().nullish(),
    /** What the block said when this was suggested. */
    before: z.string().nullish(),
})

export const memoThreadSchema = z.object({
    id: z.string(),
    pageId: z.string(),
    blockId: z.string().nullish(),
    propertyId: z.string().nullish(),
    anchor: anchorSchema.nullish(),
    suggestion: suggestionSchema.nullish().catch(null),
    outcome: z.enum(['accepted', 'rejected']).nullish(),
    author: authorSchema,
    resolvedAt: isoDateStringSchema.nullable(),
    resolvedBy: authorSchema.nullish(),
    createdAt: isoDateStringSchema,
    comments: z.array(commentSchema),
})

export const memoThreadListSchema = z.object({ items: z.array(memoThreadSchema), nextCursor: z.string().nullable() })

export type ThreadState = 'open' | 'resolved'
export type ThreadAnchor = z.infer<typeof anchorSchema>
/** Where a conversation begins. Without a block or a property it is about the whole page. */
export type ThreadPlace = { blockId: string | null; anchor: ThreadAnchor | null; propertyId?: string }
export type MemoComment = z.output<typeof commentSchema>
export type MemoReaction = z.output<typeof reactionSchema>
export type MemoSuggestion = z.output<typeof suggestionSchema>
export type MemoThread = z.output<typeof memoThreadSchema>
export type MemoThreadList = z.output<typeof memoThreadListSchema>
/** What takes the place of the text of a block, what should stand below a block, or that a block should go. */
export type NewSuggestion = { type: 'edit'; text: string } | { type: 'insert'; markdown: string; position: { after: string } } | { type: 'delete' }
export type NewThread = { id: string; place: ThreadPlace; text: string; suggestion: NewSuggestion | null }
