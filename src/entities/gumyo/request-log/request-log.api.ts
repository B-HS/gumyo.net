import { requestLogPageApiSchema } from '@entities/gumyo/request-log/request-log.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { toKstRange } from '@shared/gumyo/lib/date-range'

/** Conditions of the request list. `from` and `to` are Korean days such as `2026-12-25`, and `path` finds a part of the path. */
export type RequestLogListQuery = {
    path?: string
    status?: number
    failedOnly?: boolean
    userId?: string
    from?: string
    to?: string
    page?: number
    limit?: number
}

const REQUESTS_PATH = '/api/admin/requests'
const DEFAULT_LIMIT = 30

export const getRequestLogs = ({ from, to, limit = DEFAULT_LIMIT, ...conditions }: RequestLogListQuery, request = fetchHub) =>
    request(REQUESTS_PATH, requestLogPageApiSchema, { ...conditions, ...toKstRange({ from, to }), limit })
