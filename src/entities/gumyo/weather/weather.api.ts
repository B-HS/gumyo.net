import { z } from 'zod'
import {
    type ForecastCacheFilter,
    forecastCacheSchema,
    issuedWeatherKeySchema,
    ownedWeatherKeySchema,
    type WeatherKeyInput,
    weatherKeyLimitSchema,
    type WeatherKeyListQuery,
    weatherKeySchema,
    type WeatherRequestListQuery,
    weatherRequestSchema,
} from '@entities/gumyo/weather/weather.schema'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { toKstRange } from '@shared/gumyo/lib/date-range'

const KEY_PATH = '/api/weather/keys'
const ADMIN_KEY_PATH = '/api/weather/admin/keys'
const REQUEST_PATH = '/api/weather/admin/logs'
const CACHE_PATH = '/api/weather/admin/cache'

const keyPageApiSchema = createApiPageSchema(ownedWeatherKeySchema)
const keyListApiSchema = createApiDataSchema(z.array(weatherKeySchema))
const issuedKeyApiSchema = createApiDataSchema(issuedWeatherKeySchema)
const requestPageApiSchema = createApiPageSchema(weatherRequestSchema)
const cacheApiSchema = createApiDataSchema(forecastCacheSchema)
const revokedApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))
const updatedApiSchema = createApiDataSchema(z.object({ updated: z.literal(true) }))
const removedApiSchema = createApiDataSchema(z.object({ removed: countSchema }))

export const getWeatherKeys = async (query: WeatherKeyListQuery, request = fetchHub) => request(ADMIN_KEY_PATH, keyPageApiSchema, query)

export const revokeWeatherKey = async (id: number) => clientFetch(createHubUrl(`${ADMIN_KEY_PATH}/${id}`), revokedApiSchema, { method: 'DELETE' })

export const updateWeatherKeyLimit = async ({ id, dailyLimit }: { id: number; dailyLimit: number }) =>
    clientFetch(createHubUrl(`${KEY_PATH}/${id}/limit`), updatedApiSchema, {
        method: 'PATCH',
        body: weatherKeyLimitSchema.parse({ dailyLimit }),
    })

export const getMyWeatherKeys = async (request = fetchHub) => request(KEY_PATH, keyListApiSchema)

export const issueWeatherKey = async ({ name, expiresInDays }: WeatherKeyInput) =>
    clientFetch(createHubUrl(KEY_PATH), issuedKeyApiSchema, { method: 'POST', body: { name, expiresInDays } })

export const revokeMyWeatherKey = async (id: number) => clientFetch(createHubUrl(`${KEY_PATH}/${id}`), deletedApiSchema, { method: 'DELETE' })

/** Reads the requests made with weather keys. `from` and `to` are days in Korea. */
export const getWeatherRequests = async (query: WeatherRequestListQuery, request = fetchHub) =>
    request(REQUEST_PATH, requestPageApiSchema, { ...query, ...toKstRange(query) })

export const getForecastCache = async (request = fetchHub) => request(CACHE_PATH, cacheApiSchema)

/** Removes the forecasts that match every given condition, or all of them for an empty filter. */
export const clearForecastCache = async ({ kind, nx, ny }: ForecastCacheFilter) =>
    clientFetch(createHubUrl(CACHE_PATH, { kind, nx, ny }), removedApiSchema, { method: 'DELETE' })
