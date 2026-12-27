import { z } from 'zod'
import { dateParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const METRICS_LOG_LIST_PATH = '/admin/metrics/logs'

/** Conditions in the address of the reports. `field` is the number whose trend is drawn, and it only counts together with a device. */
export const metricsLogListSchema = z.object({ deviceId: textParam, field: textParam, from: dateParam, to: dateParam, page: pageParam })

export type MetricsLogListAddress = z.output<typeof metricsLogListSchema>
