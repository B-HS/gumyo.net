import { z } from 'zod'
import { EVENT_STATUSES } from '@entities/hub-calendar/hub-calendar.validate'
import { toKstRange } from '@shared/gumyo/lib/date-range'
import { booleanParam, createEnumParam, dateParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

const orderParam = createEnumParam(SORT_ORDERS)

/** Conditions in the address of the events of every user. `from` and `to` are days on the clock of the owner. */
export const calendarEventListSchema = z.object({
    q: textParam,
    status: createEnumParam(EVENT_STATUSES),
    userId: textParam,
    from: dateParam,
    to: dateParam,
    groupId: textParam,
    sort: createEnumParam(['start']),
    order: orderParam,
    page: pageParam,
})

export const calendarGroupListSchema = z.object({ q: textParam, userId: textParam, page: pageParam })

/** The hub looks for `q` in the name and in the email of the owner. */
export const calendarSubscriptionListSchema = z.object({
    q: textParam,
    isActive: booleanParam,
    sort: createEnumParam(['createdAt']),
    order: orderParam,
    page: pageParam,
})

/** Conditions in the address of the deleted events. `from` and `to` are days in Korea. */
export const deletedEventListSchema = z.object({
    q: textParam,
    userId: textParam,
    from: dateParam,
    to: dateParam,
    sort: createEnumParam(['deletedAt']),
    order: orderParam,
    page: pageParam,
})

export type CalendarEventListAddress = z.output<typeof calendarEventListSchema>
export type CalendarGroupListAddress = z.output<typeof calendarGroupListSchema>
export type CalendarSubscriptionListAddress = z.output<typeof calendarSubscriptionListSchema>
export type DeletedEventListAddress = z.output<typeof deletedEventListSchema>

/** Takes away `sort`, which only marks the column in the address. The hub sorts each of these lists by one time and reads `order` alone. */
export const toCalendarListQuery = <Query extends { sort?: string }>(query: Query) => ({ ...query, sort: undefined })

/** Turns the conditions of the address into those of the hub, which keeps the time of a deletion as an instant. */
export const toDeletedEventListQuery = (query: DeletedEventListAddress) => ({ ...toCalendarListQuery(query), ...toKstRange(query) })
