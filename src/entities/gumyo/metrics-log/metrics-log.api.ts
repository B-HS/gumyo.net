import { metricsLogPageApiSchema, metricsSeriesApiSchema } from '@entities/gumyo/metrics-log/metrics-log.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { toKstRange } from '@shared/gumyo/lib/date-range'

/** Conditions of the reports. `from` and `to` are Korean days such as `2026-12-25`. */
export type MetricsLogListQuery = { deviceId?: string; from?: string; to?: string; page?: number }

export type MetricsSeriesQuery = Required<Pick<MetricsLogListQuery, 'deviceId'>> & Pick<MetricsLogListQuery, 'from' | 'to'> & { field: string }

const LOG_PATH = '/api/metrics/logs'
const SERIES_PATH = '/api/metrics/series'
const LIMIT = 30
const FIRST_PAGE = 1

/** Lists the reports of all devices or of one, newest first. Reports have no ID, and those of one batch share their time, so each gets its `position`. */
export const listMetricsLogs = async ({ deviceId, from, to, page = FIRST_PAGE }: MetricsLogListQuery, request = fetchHub) => {
    const offset = (page - FIRST_PAGE) * LIMIT
    const { data, pagination } = await request(LOG_PATH, metricsLogPageApiSchema, { deviceId, ...toKstRange({ from, to }), limit: LIMIT, offset })
    return { data: data.map((log, index) => ({ ...log, position: offset + index })), pagination }
}

/** Reads the latest values of one number in the reports of a device, oldest first. */
export const getMetricsSeries = ({ deviceId, field, from, to }: MetricsSeriesQuery, request = fetchHub) =>
    request(SERIES_PATH, metricsSeriesApiSchema, { deviceId, field, ...toKstRange({ from, to }) })
