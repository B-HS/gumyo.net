import { queryOptions, useQueryClient } from '@tanstack/react-query'
import {
    getLogEvent,
    getLogEvents,
    getLogStats,
    type LogEventListQuery,
    type LogStatsQuery,
    reopenLogEvent,
    resolveLogEvent,
    resolveLogEvents,
    withLogEventPeriod,
} from '@entities/gumyo/log-event/log-event.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'

type LogEventMutationOptions<Input, Output> = { onSuccess?: (output: Output, input: Input) => void | Promise<void> }

const CHANGED_KEYS = [CONSOLE_QUERY_KEY.LOG_EVENTS.ALL, CONSOLE_QUERY_KEY.DASHBOARD.ALL]
const RESOLVE_ERROR_MESSAGE = '해결로 표시하지 못했습니다.'
const REOPEN_ERROR_MESSAGE = '해결 표시를 되돌리지 못했습니다.'

export const logEventListQueryOptions = (query: LogEventListQuery, request?: HubRequest) => {
    const searchedQuery = withLogEventPeriod(query)
    return queryOptions({
        queryKey: CONSOLE_QUERY_KEY.LOG_EVENTS.LIST(searchedQuery),
        queryFn: () => getLogEvents(searchedQuery, request),
    })
}

export const logEventQueryOptions = (id: number, request?: HubRequest) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.LOG_EVENTS.DETAIL(id), queryFn: () => getLogEvent(id, request) })

export const logStatsQueryOptions = (query: LogStatsQuery, request?: HubRequest) =>
    queryOptions({ queryKey: CONSOLE_QUERY_KEY.LOG_STATS.LIST(query), queryFn: () => getLogStats(query, request) })

const useLogEventMutation = <Input, Output>(
    change: (input: Input) => Promise<Output>,
    errorMessage: string,
    { onSuccess }: LogEventMutationOptions<Input, Output>,
) => {
    const queryClient = useQueryClient()

    const changeOrRefresh = async (input: Input) => {
        try {
            return await change(input)
        } catch (error) {
            if (isMissing(error)) void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.LOG_EVENTS.ALL })
            throw error
        }
    }

    return useToastMutation({
        mutationFn: changeOrRefresh,
        invalidate: CHANGED_KEYS,
        toErrorMessage: (error) => getConsoleErrorMessage(error, errorMessage),
        onSuccess,
    })
}

/** Marks an event as resolved. A failure shows a toast. The caller shows the one for a success, because it offers to undo. */
export const useResolveLogEvent = (options: LogEventMutationOptions<number, Awaited<ReturnType<typeof resolveLogEvent>>> = {}) =>
    useLogEventMutation(resolveLogEvent, RESOLVE_ERROR_MESSAGE, options)

export const useReopenLogEvent = (options: LogEventMutationOptions<number, Awaited<ReturnType<typeof reopenLogEvent>>> = {}) =>
    useLogEventMutation(reopenLogEvent, REOPEN_ERROR_MESSAGE, options)

export const useResolveLogEvents = (options: LogEventMutationOptions<readonly number[], Awaited<ReturnType<typeof resolveLogEvents>>> = {}) =>
    useLogEventMutation(resolveLogEvents, RESOLVE_ERROR_MESSAGE, options)
