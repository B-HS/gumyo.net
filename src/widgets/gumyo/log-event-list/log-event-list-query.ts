import { z } from 'zod'
import type { LogEventListQuery } from '@entities/gumyo/log-event/log-event.api'
import { LOG_EVENT_STATES, LOG_SEVERITY } from '@entities/gumyo/log-event/log-event.schema'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { addDaysToDateOnly, getTodayDateOnly } from '@shared/lib/date-only'
import { createEnumParam, dateParam, hasListConditions, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const LOG_EVENT_LIST_PATH = '/admin/logs'

export const ALL_STATES = 'all'

const SERVICE_PERIOD_DAYS = 30

const severityParam = z
    .string()
    .transform(Number)
    .pipe(z.union([z.literal(LOG_SEVERITY.WARN), z.literal(LOG_SEVERITY.ERROR), z.literal(LOG_SEVERITY.FATAL)]))
    .optional()
    .catch(undefined)

/**
 * Conditions in the address of the event list. An address without any shows unresolved events from ERROR up.
 * `state=all` keeps the whole list in the address, and it is filled in whenever another condition stands without a state.
 */
export const logEventListSchema = z
    .object({
        state: createEnumParam([...LOG_EVENT_STATES, ALL_STATES]),
        severityGte: severityParam,
        service: textParam,
        errorCode: textParam,
        deviceId: textParam,
        userId: textParam,
        correlationId: textParam,
        path: textParam,
        from: dateParam,
        to: dateParam,
        page: pageParam,
    })
    .transform((query) =>
        hasListConditions(query)
            ? { ...query, state: query.state ?? ALL_STATES }
            : { ...query, state: 'unresolved' as const, severityGte: LOG_SEVERITY.ERROR },
    )

export type LogEventListAddress = z.output<typeof logEventListSchema>

/** Turns the conditions of the address into those of the hub, which has no word for every state. */
export const toLogEventListQuery = ({ state, ...query }: LogEventListAddress): LogEventListQuery => ({
    ...query,
    state: state === ALL_STATES ? undefined : state,
})

/** Services that sent an event in the last 30 days, which are the choices of the service filter. */
export const createServiceStatsQuery = () =>
    ({ groupBy: 'service', from: addDaysToDateOnly(getTodayDateOnly(KST_TIME_ZONE), 1 - SERVICE_PERIOD_DAYS) }) as const
