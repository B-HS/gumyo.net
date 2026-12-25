import { z } from 'zod'
import { booleanParam, dateParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const REQUEST_LOG_LIST_PATH = '/admin/logs/requests'

const MIN_STATUS = 100
const MAX_STATUS = 599

/** The hub refuses the whole request for a status outside this range. */
const statusParam = z.string().transform(Number).pipe(z.int().min(MIN_STATUS).max(MAX_STATUS)).optional().catch(undefined)

export const requestLogListSchema = z.object({
    path: textParam,
    status: statusParam,
    failedOnly: booleanParam,
    userId: textParam,
    from: dateParam,
    to: dateParam,
    page: pageParam,
})

export type RequestLogListAddress = z.output<typeof requestLogListSchema>
