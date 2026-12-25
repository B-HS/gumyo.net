import { z } from 'zod'
import { AI_STREAM_INTERRUPTED_CODE, parseSseFrame } from '@entities/ai/ai.api'
import type { AiProviderName } from '@entities/ai/ai.type'
import { aiSessionMessageSchema, aiSessionSchema } from '@entities/mail/ai-session/ai-session.schema'
import { createApiDataSchema, createApiPageSchema, createPathIdSchema } from '@shared/api/api-envelope'
import { ApiError, toNetworkError } from '@shared/api/api-error'
import { clientFetch, sendBrowserRequest } from '@shared/api/client-fetch'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { createHubUrl, type HubQuery } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

type AiSessionInput = { provider: AiProviderName; modelId: string; featureKey: string; title?: string }

type AiSessionChanges = { sessionId: string; title?: string; modelId?: string }

type AiSessionQuestion = { sessionId: string; modelId: string; content: string; context?: string }

type AnswerHandlers = { signal: AbortSignal; onAnswer: (answer: string) => void }

const SESSION_PATH = '/api/ai/sessions'
const SESSION_ID_MAX_LENGTH = 64
const SESSION_LIST_LIMIT = 50
const SESSION_MESSAGE_LIMIT = 100
const REQUEST_TIMEOUT_MS = 30_000
const EVENT_STREAM_MEDIA_TYPE = 'text/event-stream'
const FRAME_SEPARATOR = /\r?\n\r?\n/

const sessionIdSchema = createPathIdSchema(SESSION_ID_MAX_LENGTH)
const sessionApiSchema = createApiDataSchema(aiSessionSchema)
const sessionPageApiSchema = createApiPageSchema(aiSessionSchema)
const messagePageApiSchema = createApiPageSchema(aiSessionMessageSchema)
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.boolean() }))
const deltaSchema = z.object({ text: z.string() })
const doneSchema = z.object({ content: z.string() })
const streamErrorSchema = z.object({ code: z.string(), message: z.string() })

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

const readChunk = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    try {
        return await reader.read()
    } catch (error) {
        throw toNetworkError(error)
    }
}

const parsePayload = <Schema extends z.ZodType>(data: string, schema: Schema) => {
    const payload = parseStoredJson(data, schema)
    if (payload === null) throw new ApiError('INVALID_RESPONSE')
    return payload
}

/**
 * Sends one question of a stored conversation and passes on the whole answer so far each time it grows. It resolves only when the hub reports the end of the answer.
 * A failure is an `ApiError`, a cut connection included, and a cancelled request keeps its `AbortError`.
 */
export const streamAiSessionAnswer = async ({ sessionId, ...question }: AiSessionQuestion, { signal, onAnswer }: AnswerHandlers) => {
    const init = createRequestInit({ method: 'POST', body: question, headers: { Accept: EVENT_STREAM_MEDIA_TYPE }, signal })
    const response = await sendBrowserRequest(createHubUrl(createSessionPath(sessionId, '/messages/stream')), init)
    const isEventStream = response.headers.get('Content-Type')?.includes(EVENT_STREAM_MEDIA_TYPE)
    if (!response.ok || !isEventStream || response.body === null) return parseApiResponse(response, z.never())

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let answer = ''

    try {
        while (true) {
            const { done, value } = await readChunk(reader)
            if (done) throw new ApiError(AI_STREAM_INTERRUPTED_CODE, undefined, { status: HTTP_STATUS.NETWORK_FAILURE })

            buffer += decoder.decode(value, { stream: true })
            const frames = buffer.split(FRAME_SEPARATOR)
            buffer = frames.pop() ?? ''

            for (const frame of frames.map((text) => parseSseFrame(text.replaceAll('\r\n', '\n')))) {
                signal.throwIfAborted()
                if (frame?.event === 'delta') {
                    answer += parsePayload(frame.data, deltaSchema).text
                    onAnswer(answer)
                }
                if (frame?.event === 'done') {
                    const { content } = parsePayload(frame.data, doneSchema)
                    if (content !== '') onAnswer(content)
                    return
                }
                if (frame?.event === 'error') {
                    const { code, message } = parsePayload(frame.data, streamErrorSchema)
                    throw new ApiError(code, message)
                }
            }
        }
    } finally {
        reader.cancel().catch(() => undefined)
    }
}
