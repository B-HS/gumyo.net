import { z } from 'zod'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const aiBlockSchema = z.object({ prompt: z.string(), answer: z.string(), madeAt: z.string().nullable() })

/** What an AI has written for a request that stays in the text. */
export type AiBlockData = z.infer<typeof aiBlockSchema>

/**
 * The document has no kind of its own for it. A block of an unknown kind keeps its data in every version of the app and of the hub,
 * and is left out where a memo is published.
 */
export const AI_BLOCK_NODE = 'unsupported'
export const AI_BLOCK = 'aiBlock'

export const EMPTY_AI_BLOCK: AiBlockData = { prompt: '', answer: '', madeAt: null }

export const createAiBlock = (data: AiBlockData) => ({ type: AI_BLOCK_NODE, attrs: { type: AI_BLOCK, data: JSON.stringify(data) } })

/** Reads the attributes of a block. `null` for one of another kind. */
export const readAiBlock = ({ type, data }: Readonly<Record<string, unknown>>) =>
    type === AI_BLOCK ? (parseStoredJson(typeof data === 'string' ? data : null, aiBlockSchema) ?? EMPTY_AI_BLOCK) : null
