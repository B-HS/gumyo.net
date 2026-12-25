import { queryOptions } from '@tanstack/react-query'
import {
    clearForecastCache,
    getForecastCache,
    getMyWeatherKeys,
    getWeatherKeys,
    getWeatherRequests,
    issueWeatherKey,
    revokeMyWeatherKey,
    revokeWeatherKey,
    updateWeatherKeyLimit,
} from '@entities/gumyo/weather/weather.api'
import type { WeatherKeyListQuery, WeatherRequestListQuery } from '@entities/gumyo/weather/weather.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { type ConsoleMutationFeedback, useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useSecretMutation } from '@shared/gumyo/hooks/use-secret-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const { MY_OVERVIEW, WEATHER_CACHE, WEATHER_KEYS, WEATHER_LOGS } = CONSOLE_QUERY_KEY

const REVOKED_MESSAGE = { NOT_FOUND: '이미 폐기된 항목입니다.' }
const KEY_QUERY_KEYS = [WEATHER_KEYS.ALL, MY_OVERVIEW.ALL]
const REVOKE_OPTIONS = {
    invalidate: KEY_QUERY_KEYS,
    successMessage: '키를 폐기했습니다.',
    toErrorMessage: (error: Error) => getConsoleErrorMessage(error, '키를 폐기하지 못했습니다.', REVOKED_MESSAGE),
}

export const weatherKeyListQueryOptions = (query: WeatherKeyListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: WEATHER_KEYS.LIST(query), queryFn: () => getWeatherKeys(query, request) })

export const myWeatherKeysQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: [...WEATHER_KEYS.ALL, 'mine'], queryFn: () => getMyWeatherKeys(request) })

export const weatherRequestListQueryOptions = (query: WeatherRequestListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: WEATHER_LOGS.LIST(query), queryFn: () => getWeatherRequests(query, request) })

export const forecastCacheQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: WEATHER_CACHE.ALL, queryFn: () => getForecastCache(request) })

/** Takes the ID of a key of any user. */
export const useRevokeWeatherKey = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeWeatherKey>>>) =>
    useConsoleMutation({ ...REVOKE_OPTIONS, mutationFn: revokeWeatherKey, ...feedback })

/** Takes the ID of a key of the visitor. */
export const useRevokeMyWeatherKey = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeMyWeatherKey>>>) =>
    useConsoleMutation({ ...REVOKE_OPTIONS, mutationFn: revokeMyWeatherKey, ...feedback })

export const useUpdateWeatherKeyLimit = (
    feedback?: ConsoleMutationFeedback<Parameters<typeof updateWeatherKeyLimit>[0], Awaited<ReturnType<typeof updateWeatherKeyLimit>>>,
) =>
    useConsoleMutation({
        mutationFn: updateWeatherKeyLimit,
        invalidate: [WEATHER_KEYS.ALL],
        successMessage: '한도를 바꿨습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '한도를 바꾸지 못했습니다.', REVOKED_MESSAGE),
        ...feedback,
    })

export const useIssueWeatherKey = () => useSecretMutation({ mutationFn: issueWeatherKey, invalidate: KEY_QUERY_KEYS })

export const useClearForecastCache = () =>
    useConsoleMutation({
        mutationFn: clearForecastCache,
        invalidate: [WEATHER_CACHE.ALL],
        successMessage: ({ removed }) => `예보 ${removed}개를 비웠습니다.`,
        toErrorMessage: (error) => getConsoleErrorMessage(error, '예보를 비우지 못했습니다.'),
    })
