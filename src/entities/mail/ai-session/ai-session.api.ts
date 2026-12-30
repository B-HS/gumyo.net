import { z } from 'zod'
import type { AiProviderName } from '@entities/ai/ai.type'
import { aiSessionSchema } from '@entities/ai/ai.type'
import { aiSessionMessageSchema } from '@entities/mail/ai-session/ai-session.schema'
import { createApiDataSchema, createApiPageSchema, createPathIdSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import { parseEventData, streamHubEvents } from '@shared/api/event-stream'
import { createHubUrl, type HubQuery } from '@shared/api/hub-url'

type AiSessionInput = { provider: AiProviderName; modelId: string; featureKey: string; title?: string }

type AiSessionChanges = { sessionId: string; title?: string; modelId?: string }

type AiSessionQuestion = { sessionId: string; modelId: string; content: string; context?: string }

type AnswerHandlers = { signal: AbortSignal; onAnswer: (answer: string) => void }

const SESSION_PATH = '/api/ai/sessions'
const SESSION_ID_MAX_LENGTH = 64
const SESSION_LIST_LIMIT = 50
const SESSION_MESSAGE_LIMIT = 100
const REQUEST_TIMEOUT_MS = 30_000

const sessionIdSchema = createPathIdSchema(SESSION_ID_MAX_LENGTH)
const sessionApiSchema = createApiDataSchema(aiSessionSchema)
const sessionPageApiSchema = createApiPageSchema(aiSessionSchema)
const messagePageApiSchema = createApiPageSchema(aiSessionMessageSchema)
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.boolean() }))
const deltaSchema = z.object({ text: z.string() })
const doneSchema = z.object({ content: z.string() })

const createSessionPath = (sessionId: string, suffix = '') => `${SESSION_PATH}/${encodeURIComponent(sessionIdSchema.parse(sessionId))}${suffix}`

const requestHub = <Schema extends z.ZodType>(path: string, schema: Schema, init: ApiRequestInit = {}, query?: HubQuery) =>
    clientFetch(createHubUrl(path, query), schema, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })

export const getAiSessions = async (featureKey: string) =>
    (await requestHub(SESSION_PATH, sessionPageApiSchema, {}, { featureKey, limit: SESSION_LIST_LIMIT })).data

const getMessagePage = async (sessionId: string, page: number) =>
    requestHub(createSessionPath(sessionId, '/messages'), messagePageApiSchema, {}, { limit: SESSION_MESSAGE_LIMIT, page })

/** Reads the newest messages, oldest first. A long conversation gives its last two pages only. */
export const getAiSessionMessages = async (sessionId: string) => {
    const firstPage = await getMessagePage(sessionId, 1)
    const { totalPages } = firstPage.pagination
    if (totalPages <= 1) return firstPage.data

    const [previousPage, lastPage] = await Promise.all([
        totalPages === 2 ? firstPage : getMessagePage(sessionId, totalPages - 1),
        getMessagePage(sessionId, totalPages),
    ])
    return [...previousPage.data, ...lastPage.data]
}

export const createAiSession = async (input: AiSessionInput) => requestHub(SESSION_PATH, sessionApiSchema, { method: 'POST', body: input })

export const updateAiSession = async ({ sessionId, ...changes }: AiSessionChanges) =>
    requestHub(createSessionPath(sessionId), sessionApiSchema, { method: 'PATCH', body: changes })

export const deleteAiSession = async (sessionId: string) => {
    await requestHub(createSessionPath(sessionId), deletedApiSchema, { method: 'DELETE' })
}

/**
 * Sends one question of a stored conversation and passes on the whole answer so far each time it grows. It resolves only when the hub reports the end of the answer.
 * A failure is an `ApiError`, a cut connection included, and a cancelled request keeps its `AbortError`.
 */
export const streamAiSessionAnswer = async ({ sessionId, ...question }: AiSessionQuestion, { signal, onAnswer }: AnswerHandlers) => {
    const url = createHubUrl(createSessionPath(sessionId, '/messages/stream'))
    let answer = ''

    for await (const { event, data } of streamHubEvents(url, { method: 'POST', body: question, signal })) {
        if (event === 'delta') {
            answer += parseEventData(data, deltaSchema).text
            onAnswer(answer)
        }
        if (event === 'done') {
            const { content } = parseEventData(data, doneSchema)
            if (content !== '') onAnswer(content)
            return
        }
    }
}
