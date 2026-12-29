import { z } from 'zod'
import { type AiChatMessage, type AiConnectInput, aiModelSchema, type AiProviderChanges, aiProviderSchema } from '@entities/ai/ai.type'
import { createApiDataSchema, createPathIdSchema, entityIdSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { parseEventData, streamHubEvents } from '@shared/api/event-stream'
import { createHubUrl } from '@shared/api/hub-url'

type AiChatRequest = { provider: string; modelId: string; messages: AiChatMessage[]; featureKey?: string }

const AI_PATH = '/api/ai'
const PROVIDERS_PATH = `${AI_PATH}/providers`
const PROVIDER_MAX_LENGTH = 50

const providerPathSchema = createPathIdSchema(PROVIDER_MAX_LENGTH)
const providerApiSchema = createApiDataSchema(aiProviderSchema)
const providerListApiSchema = createApiDataSchema(z.array(aiProviderSchema))
const modelListApiSchema = createApiDataSchema(z.array(aiModelSchema))
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))
const deltaSchema = z.object({ text: z.string() })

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

/**
 * Sends one question and passes the answer on piece by piece. It resolves only when the hub reports the end of the answer.
 * A failure before or during the answer is an `ApiError` with the hub code, a cut connection is an error too, and a cancelled request keeps its `AbortError`.
 * Whatever ends the reading, an error thrown by `onDelta` included, also closes the connection, so the hub stops writing the answer.
 */
export const streamAiChat = async (request: AiChatRequest, { signal, onDelta }: { signal: AbortSignal; onDelta: (text: string) => void }) => {
    const events = streamHubEvents(createHubUrl(`${AI_PATH}/completions/stream`), { method: 'POST', body: request, signal })
    for await (const { event, data } of events) {
        if (event === 'done') return
        if (event === 'delta') onDelta(parseEventData(data, deltaSchema).text)
    }
}
