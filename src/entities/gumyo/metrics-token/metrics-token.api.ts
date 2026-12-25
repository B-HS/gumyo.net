import { z } from 'zod'
import {
    issuedMetricsTokenSchema,
    metricsDeviceSchema,
    type MetricsTokenInput,
    metricsTokenSchema,
} from '@entities/gumyo/metrics-token/metrics-token.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { isApiError } from '@shared/api/api-error'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const TOKEN_PATH = '/api/metrics/tokens'
const DEVICE_PATH = '/api/metrics/devices'
const NOT_CONFIGURED_CODE = 'SERVICE_NOT_CONFIGURED'

const tokenListApiSchema = createApiDataSchema(z.array(metricsTokenSchema))
const issuedTokenApiSchema = createApiDataSchema(issuedMetricsTokenSchema)
const revokedApiSchema = createApiDataSchema(z.object({ revoked: z.literal(true) }))
const deviceListApiSchema = createApiDataSchema(z.array(metricsDeviceSchema))

/** Reads every token, newest first. Resolves to `null` when the hub has no metrics store, which is a state of the screen and not a failure. */
export const getMetricsTokens = async (request = fetchHub) => {
    try {
        return await request(TOKEN_PATH, tokenListApiSchema)
    } catch (error) {
        if (isApiError(error) && error.code === NOT_CONFIGURED_CODE) return null
        throw error
    }
}

export const getMetricsDevices = async (request = fetchHub) => request(DEVICE_PATH, deviceListApiSchema)

export const issueMetricsToken = async ({ alias, scope, expiresInDays, dailyLimit }: MetricsTokenInput) =>
    clientFetch(createHubUrl(TOKEN_PATH), issuedTokenApiSchema, { method: 'POST', body: { alias, scope, expiresInDays, dailyLimit } })

export const revokeMetricsToken = async (id: number) => clientFetch(createHubUrl(`${TOKEN_PATH}/${id}`), revokedApiSchema, { method: 'DELETE' })
