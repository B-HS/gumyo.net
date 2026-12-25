import { z } from 'zod'
import { type ApiTokenFormValues, apiTokenListSchema, issuedApiTokenSchema } from '@entities/trip/developer-api/token.validate'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const API_TOKENS_PATH = '/api/developer-tokens'
const END_OF_DAY = 'T23:59:59.000Z'

const revokedSchema = createApiDataSchema(z.object({ revoked: z.literal(true) }))

export const fetchApiTokens = async () => (await clientFetch(API_TOKENS_PATH, createApiDataSchema(apiTokenListSchema))).items

/** Issues a token that works until the end of `expiresOn` in UTC. The answer is the only place where the whole token can be read. */
export const issueApiToken = ({ label, scopes, expiresOn }: ApiTokenFormValues) =>
    clientFetch(API_TOKENS_PATH, createApiDataSchema(issuedApiTokenSchema), {
        method: 'POST',
        body: { label, scopes, expiresAt: expiresOn === null ? null : `${expiresOn}${END_OF_DAY}` },
    })

export const revokeApiToken = (tokenId: string) =>
    clientFetch(`${API_TOKENS_PATH}/${encodeURIComponent(tokenId)}`, revokedSchema, { method: 'DELETE' })
