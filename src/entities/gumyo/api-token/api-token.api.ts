import { z } from 'zod'
import {
    apiTokenChoicesSchema,
    type ApiTokenIssueInput,
    type ApiTokenListQuery,
    apiTokenSchema,
    issuedApiTokenSchema,
    ownedApiTokenSchema,
} from '@entities/gumyo/api-token/api-token.schema'
import { createApiDataSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const ADMIN_TOKEN_PATH = '/api/admin/api-tokens'
const MY_TOKEN_PATH = '/api/auth/token'

const tokenPageApiSchema = createApiPageSchema(ownedApiTokenSchema)
const tokenListApiSchema = createApiDataSchema(z.array(apiTokenSchema))
const choicesApiSchema = createApiDataSchema(apiTokenChoicesSchema)
const issuedApiSchema = createApiDataSchema(issuedApiTokenSchema)
const revokedApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))

export const getApiTokens = async (query: ApiTokenListQuery, request = fetchHub) => request(ADMIN_TOKEN_PATH, tokenPageApiSchema, query)

export const revokeApiToken = async (id: number) => clientFetch(createHubUrl(`${ADMIN_TOKEN_PATH}/${id}`), revokedApiSchema, { method: 'DELETE' })

export const getMyApiTokens = async (request = fetchHub) => request(MY_TOKEN_PATH, tokenListApiSchema)

export const getMyApiTokenChoices = async (request = fetchHub) => request(`${MY_TOKEN_PATH}/permissions`, choicesApiSchema)

export const issueMyApiToken = async (input: ApiTokenIssueInput) =>
    clientFetch(createHubUrl(MY_TOKEN_PATH), issuedApiSchema, { method: 'POST', body: input })

export const revokeMyApiToken = async (id: number) => clientFetch(createHubUrl(`${MY_TOKEN_PATH}/${id}`), deletedApiSchema, { method: 'DELETE' })
