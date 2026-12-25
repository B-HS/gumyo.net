import { z } from 'zod'
import { aiConversationSchema, aiModelSchema } from '@entities/trip/ai/ai.validate'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import type { AiProvider } from '@shared/trip/constants/ai'

const AI_API_PATH = '/api/ai'

const modelListApiSchema = createApiDataSchema(z.array(aiModelSchema))
const conversationApiSchema = createApiDataSchema(aiConversationSchema)

export const fetchTripAiModels = (provider: AiProvider) => clientFetch(`${AI_API_PATH}/models?provider=${provider}`, modelListApiSchema)

export const fetchTripAiConversation = (conversationId: string) =>
    clientFetch(`${AI_API_PATH}/conversations/${encodeURIComponent(conversationId)}`, conversationApiSchema)
