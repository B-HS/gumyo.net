import { z } from 'zod'
import {
    type AskFound,
    askFoundSchema,
    askMessageSchema,
    askPromptSchema,
    askSchema,
    type AskScope,
    type AskSource,
    type IndexSettings,
    indexSettingsSchema,
} from '@entities/memo/ask/ask.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { isApiError } from '@shared/api/api-error'
import { clientFetch } from '@shared/api/client-fetch'
import { parseEventData, streamHubEvents } from '@shared/api/event-stream'
import { createHubUrl } from '@shared/api/hub-url'

export type AskQuestion = { content: string; provider: string; modelId: string }

export type AskListener = {
    signal: AbortSignal
    onFound: (found: AskFound) => void
    onDelta: (text: string) => void
}

const ASKS_PATH = '/api/memo/asks'
const INDEX_PATH = '/api/memo/rag/settings'
const PAGE_SIZE = 50
const NOT_FOUND_CODE = 'MEMO_ASK_NOT_FOUND'

const askOneSchema = createApiDataSchema(askSchema)
const askListSchema = createApiDataSchema(z.object({ items: z.array(askSchema), nextCursor: z.string().nullable() }))
const messageOneSchema = createApiDataSchema(askMessageSchema)
const messageListSchema = createApiDataSchema(z.array(askMessageSchema).readonly())
const promptOneSchema = createApiDataSchema(askPromptSchema)
const indexSchema = createApiDataSchema(indexSettingsSchema)
const deltaSchema = z.object({ text: z.string() })

const createUrl = (id: string, part = '') => createHubUrl(`${ASKS_PATH}/${encodeURIComponent(id)}${part}`)

export const askApi = {
    list: (cursor: string, signal?: AbortSignal) =>
        clientFetch(createHubUrl(ASKS_PATH, { cursor: cursor || undefined, limit: PAGE_SIZE }), askListSchema, { signal }),
    /** Starts a conversation. Sending the same id again does not make another. */
    add: (id: string, scope: AskScope | null) => clientFetch(createHubUrl(ASKS_PATH), askOneSchema, { method: 'POST', body: { id, scope } }),
    change: (id: string, changes: { title?: string; scope?: AskScope | null }) =>
        clientFetch(createUrl(id), askOneSchema, { method: 'PATCH', body: changes }),
    remove: (id: string) => clientFetch(createUrl(id), z.unknown(), { method: 'DELETE' }),
    /** A conversation that nobody has begun has no messages. */
    listMessages: async (id: string, signal?: AbortSignal) => {
        try {
            return await clientFetch(createUrl(id, '/messages'), messageListSchema, { signal })
        } catch (error) {
            if (isApiError(error) && error.code === NOT_FOUND_CODE) return []
            throw error
        }
    },
    /** Asks a model that the hub reaches. It resolves to the answer as the hub keeps it, whose numbers may differ from what came piece by piece. */
    ask: async (id: string, question: AskQuestion, { signal, onFound, onDelta }: AskListener) => {
        for await (const { event, data } of streamHubEvents(createUrl(id, '/messages'), { method: 'POST', body: question, signal })) {
            if (event === 'sources') onFound(parseEventData(data, askFoundSchema))
            if (event === 'delta') onDelta(parseEventData(data, deltaSchema).text)
            if (event === 'done') return parseEventData(data, askMessageSchema)
        }
        return null
    },
    /** What a model on this device is to be asked. */
    createPrompt: (id: string, content: string, signal: AbortSignal) =>
        clientFetch(createUrl(id, '/prompt'), promptOneSchema, { method: 'POST', body: { content }, signal }),
    /** Keeps what a model on this device has answered. */
    addAnswer: (id: string, answer: { question: string; content: string; modelId: string; sources: readonly AskSource[] }) =>
        clientFetch(createUrl(id, '/answers'), messageOneSchema, { method: 'POST', body: answer }),
}

export const indexApi = {
    read: (signal?: AbortSignal) => clientFetch(createHubUrl(INDEX_PATH), indexSchema, { signal }),
    /** `null` stops it and deletes what was prepared. */
    choose: (indexer: IndexSettings['indexer']) => clientFetch(createHubUrl(INDEX_PATH), indexSchema, { method: 'PUT', body: { indexer } }),
}
