import { z } from 'zod'
import { countSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { booleanParam, createEnumParam, dateParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

export const WEATHER_KEY_SORTS = ['createdAt', 'lastUsedAt', 'usage'] as const
export const FORECAST_KINDS = ['current', 'ultra-short', 'short-term'] as const
export const MAX_DAILY_LIMIT = 100_000

const DAILY_LIMIT_MESSAGE = `1~${MAX_DAILY_LIMIT.toLocaleString('ko-KR')} 사이의 정수를 입력하세요.`

export const weatherKeySchema = z.object({
    id: entityIdSchema,
    name: z.string().nullable(),
    dailyLimit: z.number().int(),
    todayUsage: countSchema,
    expiresAt: isoDateStringSchema.nullable(),
    lastUsedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const ownedWeatherKeySchema = weatherKeySchema.extend({ userId: z.string(), userEmail: z.string() })

export const issuedWeatherKeySchema = weatherKeySchema
    .pick({ id: true, name: true, dailyLimit: true, expiresAt: true, createdAt: true })
    .extend({ key: z.string().min(1) })

export const weatherRequestSchema = z.object({
    id: entityIdSchema,
    keyId: z.number().int().nullable(),
    keyName: z.string().nullable(),
    userId: z.string().nullable(),
    userEmail: z.string().nullable(),
    endpoint: z.string(),
    nx: z.number().int().nullable(),
    ny: z.number().int().nullable(),
    statusCode: z.number().int(),
    durationMs: countSchema.nullable(),
    errorCode: z.string().nullable(),
    ip: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

export const cachedForecastSchema = z.object({
    kind: z.enum(FORECAST_KINDS),
    nx: z.number().int(),
    ny: z.number().int(),
    baseDate: z.string(),
    baseTime: z.string(),
    expiresAt: isoDateStringSchema,
    isNoData: z.boolean(),
})

export const forecastCacheSchema = z.object({ capacity: countSchema, entries: z.array(cachedForecastSchema) })

export const weatherKeyLimitSchema = z.object({
    dailyLimit: z.number(DAILY_LIMIT_MESSAGE).int(DAILY_LIMIT_MESSAGE).min(1, DAILY_LIMIT_MESSAGE).max(MAX_DAILY_LIMIT, DAILY_LIMIT_MESSAGE),
})

export const weatherKeyListQuerySchema = z.object({
    q: textParam,
    userId: textParam,
    sort: createEnumParam(WEATHER_KEY_SORTS),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

const positiveIntParam = z.coerce.number().pipe(z.int32().positive()).optional().catch(undefined)

export const weatherRequestListQuerySchema = z.object({
    q: textParam,
    status: positiveIntParam,
    failedOnly: booleanParam,
    keyId: positiveIntParam,
    userId: textParam,
    from: dateParam,
    to: dateParam,
    page: pageParam,
})

export type WeatherKey = z.infer<typeof weatherKeySchema>
export type OwnedWeatherKey = z.infer<typeof ownedWeatherKeySchema>
export type IssuedWeatherKey = z.infer<typeof issuedWeatherKeySchema>
export type WeatherKeyInput = { name?: string; expiresInDays?: number }
export type WeatherRequest = z.infer<typeof weatherRequestSchema>
export type CachedForecast = z.infer<typeof cachedForecastSchema>
export type ForecastCacheFilter = Partial<Pick<CachedForecast, 'kind' | 'nx' | 'ny'>>
export type WeatherKeyListQuery = z.infer<typeof weatherKeyListQuerySchema>
export type WeatherRequestListQuery = z.infer<typeof weatherRequestListQuerySchema>
