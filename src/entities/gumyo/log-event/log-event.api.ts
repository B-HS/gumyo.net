import {
    type LOG_EVENT_STATES,
    type LOG_STATS_GROUPS,
    logEventApiSchema,
    logEventPageApiSchema,
    logResolutionApiSchema,
    logResolutionCountApiSchema,
    logStatsApiSchema,
} from '@entities/gumyo/log-event/log-event.schema'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { toKstRange } from '@shared/gumyo/lib/date-range'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { addDaysToDateOnly, getTodayDateOnly } from '@shared/lib/date-only'
import { getPageOffset } from '@shared/lib/pagination'

/** Conditions of the event list. `from` and `to` are Korean days such as `2026-12-25`. */
export type LogEventListQuery = {
    service?: string
    severityGte?: number
    category?: string
    deviceId?: string
    errorCode?: string
    correlationId?: string
    source?: string
    path?: string
    userId?: string
    state?: (typeof LOG_EVENT_STATES)[number]
    from?: string
    to?: string
    page?: number
    limit?: number
}

/** Korean days of the first and the last event to count, and what is counted together. */
export type LogStatsQuery = { from?: string; to?: string; groupBy: (typeof LOG_STATS_GROUPS)[number] }

const LOGS_PATH = '/api/logs'
const FIRST_PAGE = 1
const DEFAULT_LIMIT = 30
const SEARCH_PERIOD_DAYS = 7

const createEventPath = (id: number) => `${LOGS_PATH}/${id}`

/**
 * Adds the first day that the hub demands when events are searched by path or user: seven days that end with `to`, or with today.
 * The list request does this by itself. A screen calls it to show the period that is really searched.
 */
export const withLogEventPeriod = <Query extends Pick<LogEventListQuery, 'path' | 'userId' | 'from' | 'to'>>(query: Query): Query => {
    const { path, userId, from, to } = query
    if (from || !(path || userId)) return query

    return { ...query, from: addDaysToDateOnly(to || getTodayDateOnly(KST_TIME_ZONE), 1 - SEARCH_PERIOD_DAYS) }
}

export const getLogEvents = (query: LogEventListQuery, request = fetchHub) => {
    const { page = FIRST_PAGE, limit = DEFAULT_LIMIT, from, to, ...conditions } = withLogEventPeriod(query)
    return request(LOGS_PATH, logEventPageApiSchema, {
        ...conditions,
        ...toKstRange({ from, to }),
        limit,
        offset: getPageOffset(page, limit),
    })
}

export const getLogEvent = (id: number, request = fetchHub) => request(createEventPath(id), logEventApiSchema)

export const getLogStats = ({ from, to, groupBy }: LogStatsQuery, request = fetchHub) =>
    request(`${LOGS_PATH}/stats`, logStatsApiSchema, { ...toKstRange({ from, to }), groupBy })

export const resolveLogEvent = (id: number) =>
    clientFetch(createHubUrl(`${createEventPath(id)}/resolve`), logResolutionApiSchema, { method: 'PATCH', body: {} })

export const reopenLogEvent = (id: number) =>
    clientFetch(createHubUrl(`${createEventPath(id)}/resolve`), logResolutionApiSchema, { method: 'DELETE' })

/** Resolves up to 200 events. The answer counts only those that were not resolved before. */
export const resolveLogEvents = (ids: readonly number[]) =>
    clientFetch(createHubUrl(`${LOGS_PATH}/resolve`), logResolutionCountApiSchema, { method: 'POST', body: { ids } })
