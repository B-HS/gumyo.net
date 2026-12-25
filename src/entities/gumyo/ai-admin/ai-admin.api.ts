import { z } from 'zod'
import type { AiSwitchStatus } from '@entities/ai/ai.type'
import {
    type AiConnectionListQuery,
    aiConnectionSchema,
    type AiPromptListQuery,
    aiPromptSchema,
    type AiSessionListQuery,
    aiSessionSchema,
} from '@entities/gumyo/ai-admin/ai-admin.schema'
import { createApiDataSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const AI_ADMIN_PATH = '/api/ai/admin'
const CONNECTIONS_PATH = `${AI_ADMIN_PATH}/providers`

const connectionPageApiSchema = createApiPageSchema(aiConnectionSchema)
const sessionPageApiSchema = createApiPageSchema(aiSessionSchema)
const promptPageApiSchema = createApiPageSchema(aiPromptSchema)
const connectionApiSchema = createApiDataSchema(aiConnectionSchema)
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))

const createConnectionUrl = (id: number) => createHubUrl(`${CONNECTIONS_PATH}/${entityIdSchema.parse(id)}`)

export const getAiConnections = (query: AiConnectionListQuery, request: HubRequest = fetchHub) =>
    request(CONNECTIONS_PATH, connectionPageApiSchema, query)

export const getAiSessions = (query: AiSessionListQuery, request: HubRequest = fetchHub) =>
    request(`${AI_ADMIN_PATH}/sessions`, sessionPageApiSchema, query)

export const getAiPrompts = (query: AiPromptListQuery, request: HubRequest = fetchHub) =>
    request(`${AI_ADMIN_PATH}/prompts`, promptPageApiSchema, query)

export const switchAiConnection = async (id: number, status: AiSwitchStatus) =>
    clientFetch(createConnectionUrl(id), connectionApiSchema, { method: 'PATCH', body: { status } })

export const deleteAiConnection = async (id: number) => {
    await clientFetch(createConnectionUrl(id), deletedApiSchema, { method: 'DELETE' })
}
