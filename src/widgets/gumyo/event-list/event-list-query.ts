import { z } from 'zod'
import { booleanParam, createEnumParam, dateParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

/** Longest search word that the hub takes. */
export const EVENT_SEARCH_MAX_LENGTH = 100

/** Conditions in the address of the events of the visitor. `from` and `to` are days on the clock of the visitor, and `groupId` also takes `UNGROUPED`. */
export const eventListSchema = z.object({
    q: z.string().trim().min(1).max(EVENT_SEARCH_MAX_LENGTH).optional().catch(undefined),
    groupId: textParam,
    from: dateParam,
    to: dateParam,
    isRecurring: booleanParam,
    sort: createEnumParam(['start', 'created', 'updated']),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

export type EventListAddress = z.output<typeof eventListSchema>
