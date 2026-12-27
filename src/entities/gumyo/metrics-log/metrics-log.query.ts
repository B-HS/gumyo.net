import { queryOptions } from '@tanstack/react-query'
import { getMetricsSeries, listMetricsLogs, type MetricsLogListQuery, type MetricsSeriesQuery } from '@entities/gumyo/metrics-log/metrics-log.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const { METRICS_LOGS, METRICS_SERIES } = CONSOLE_QUERY_KEY

export const metricsLogListQueryOptions = ({ deviceId, from, to, page }: MetricsLogListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: METRICS_LOGS.LIST({ deviceId, from, to, page }),
        queryFn: () => listMetricsLogs({ deviceId, from, to, page }, request),
    })

export const metricsSeriesQueryOptions = (query: MetricsSeriesQuery) =>
    queryOptions({ queryKey: METRICS_SERIES.LIST(query), queryFn: () => getMetricsSeries(query) })
