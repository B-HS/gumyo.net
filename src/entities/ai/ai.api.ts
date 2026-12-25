import { z } from 'zod'
import { type AiChatMessage, type AiConnectInput, aiModelSchema, type AiProviderChanges, aiProviderSchema } from '@entities/ai/ai.type'
import { createApiDataSchema, createPathIdSchema, entityIdSchema } from '@shared/api/api-envelope'
import { ApiError, toNetworkError } from '@shared/api/api-error'
import { clientFetch, fetchHub, type HubRequest, sendBrowserRequest } from '@shared/api/client-fetch'
import { createRequestInit } from '@shared/api/create-request-init'
import { createHubUrl } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

type AiChatRequest = { provider: string; modelId: string; messages: AiChatMessage[]; featureKey?: string }

/** Code of the error for a stream that ends before the hub says that the answer is complete. */
export const AI_STREAM_INTERRUPTED_CODE = 'AI_STREAM_INTERRUPTED'

const AI_PATH = '/api/ai'
const PROVIDERS_PATH = `${AI_PATH}/providers`
const PROVIDER_MAX_LENGTH = 50
const EVENT_STREAM_MEDIA_TYPE = 'text/event-stream'
const FRAME_SEPARATOR = '\n\n'
const EVENT_FIELD = 'event:'
const DATA_FIELD = 'data:'
const DEFAULT_EVENT_NAME = 'message'

const providerPathSchema = createPathIdSchema(PROVIDER_MAX_LENGTH)
const providerApiSchema = createApiDataSchema(aiProviderSchema)
const providerListApiSchema = createApiDataSchema(z.array(aiProviderSchema))
const modelListApiSchema = createApiDataSchema(z.array(aiModelSchema))
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))
const deltaSchema = z.object({ text: z.string() })
const streamErrorSchema = z.object({ code: z.string(), message: z.string() })

const createModelsPath = (provider: string) => `${AI_PATH}/${encodeURIComponent(providerPathSchema.parse(provider))}/models`

const createProviderUrl = (id: number) => createHubUrl(`${PROVIDERS_PATH}/${entityIdSchema.parse(id)}`)

export const getAiProviders = (request: HubRequest = fetchHub) => request(PROVIDERS_PATH, providerListApiSchema)

export const getAiModels = async (provider: string, request: HubRequest = fetchHub) => request(createModelsPath(provider), modelListApiSchema)

/**
 * Connects a provider, or replaces the credentials of its connection. The hub asks the provider first, so it can take several seconds.
 * Refused credentials fail with `AI_CREDENTIALS_INVALID`, whose status is 401 although the visitor is still logged in.
 */
export const connectAiProvider = (input: AiConnectInput) =>
    clientFetch(createHubUrl(PROVIDERS_PATH), providerApiSchema, { method: 'POST', body: input })

export const updateAiProvider = async (id: number, changes: AiProviderChanges) =>
    clientFetch(createProviderUrl(id), providerApiSchema, { method: 'PATCH', body: changes })

export const deleteAiProvider = async (id: number) => {
    await clientFetch(createProviderUrl(id), deletedApiSchema, { method: 'DELETE' })
}

export const refreshAiModels = async (provider: string) => {
    await clientFetch(createHubUrl(`${createModelsPath(provider)}/refresh`), modelListApiSchema, { method: 'POST' })
}

const listFieldValues = (lines: readonly string[], field: string) =>
    lines.filter((line) => line.startsWith(field)).map((line) => line.slice(field.length).replace(/^ /, ''))

export const parseSseFrame = (frame: string) => {
    const lines = frame.split('\n')
    const data = listFieldValues(lines, DATA_FIELD)
    if (data.length === 0) return null

    return { event: listFieldValues(lines, EVENT_FIELD).at(-1)?.trim() ?? DEFAULT_EVENT_NAME, data: data.join('\n') }
}

const readChunk = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    try {
        return await reader.read()
    } catch (error) {
        throw toNetworkError(error)
    }
}

const closeStream = (reader: ReadableStreamDefaultReader<Uint8Array>) => {
    reader.cancel().catch(() => undefined)
}

const parsePayload = <Schema extends z.ZodType>(data: string, schema: Schema) => {
    const payload = parseStoredJson(data, schema)
    if (payload === null) throw new ApiError('INVALID_RESPONSE')
    return payload
}

/**
 * Sends one question and passes the answer on piece by piece. It resolves only when the hub reports the end of the answer.
 * A failure before or during the answer is an `ApiError` with the hub code, a cut connection is an error too, and a cancelled request keeps its `AbortError`.
 * Whatever ends the reading, an error thrown by `onDelta` included, also closes the connection, so the hub stops writing the answer.
 */
export const streamAiChat = async (request: AiChatRequest, { signal, onDelta }: { signal: AbortSignal; onDelta: (text: string) => void }) => {
    const init = createRequestInit({ method: 'POST', body: request, headers: { Accept: EVENT_STREAM_MEDIA_TYPE }, signal })
    const response = await sendBrowserRequest(createHubUrl(`${AI_PATH}/completions/stream`), init)
    const isEventStream = response.headers.get('Content-Type')?.includes(EVENT_STREAM_MEDIA_TYPE)
    if (!isEventStream || response.body === null) return parseApiResponse(response, z.never())

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
        while (true) {
            const { done, value } = await readChunk(reader)
            if (done) throw new ApiError(AI_STREAM_INTERRUPTED_CODE, undefined, { status: HTTP_STATUS.NETWORK_FAILURE })

            buffer += decoder.decode(value, { stream: true })
            const frames = buffer.split(FRAME_SEPARATOR)
            buffer = frames.pop() ?? ''

            for (const frame of frames.map(parseSseFrame)) {
                signal.throwIfAborted()
                if (frame?.event === 'done') return
                if (frame?.event === 'delta') onDelta(parsePayload(frame.data, deltaSchema).text)
                if (frame?.event === 'error') {
                    const { code, message } = parsePayload(frame.data, streamErrorSchema)
                    throw new ApiError(code, message)
                }
            }
        }
    } finally {
        closeStream(reader)
    }
}
