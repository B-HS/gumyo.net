import { z } from 'zod'
import {
    calendarEventListItemSchema,
    calendarEventSchema,
    type CalendarEventChanges,
    type CalendarEventPeriod,
    type CalendarGroup,
    calendarGroupSchema,
    calendarOccurrenceSchema,
    calendarSubscriptionSchema,
} from '@entities/hub-calendar/hub-calendar.type'
import {
    calendarEventFormSchema,
    type CalendarEventFormValues,
    calendarGroupChangesSchema,
    calendarGroupFormSchema,
    type CalendarGroupFormValues,
    calendarIdSchema,
    dateRangeSchema,
    type OccurrenceTarget,
    occurrenceTargetSchema,
} from '@entities/hub-calendar/hub-calendar.validate'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { isApiError } from '@shared/api/api-error'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { addDaysToDateOnly } from '@shared/lib/date-only'

export type DateRange = z.infer<typeof dateRangeSchema>

/** Which stored events to find. `groupId` also takes `UNGROUPED`, and the period has no longest length. */
export type CalendarEventListQuery = {
    q?: string
    groupId?: string
    from?: string
    to?: string
    isRecurring?: boolean
    sort?: 'start' | 'created' | 'updated'
    order?: 'asc' | 'desc'
    page?: number
    limit?: number
}

const EVENT_PATH = '/api/calendar/events'
const GROUP_PATH = '/api/calendar/groups'
const SUBSCRIPTION_PATH = '/api/calendar/subscription'
const SUBSCRIPTION_NOT_FOUND_CODE = 'CALENDAR_SUBSCRIPTION_NOT_FOUND'
const MAX_RANGE_DAYS = 366

const eventApiSchema = createApiDataSchema(calendarEventSchema)
const occurrenceListApiSchema = createApiDataSchema(z.array(calendarOccurrenceSchema))
const eventPageApiSchema = createApiPageSchema(calendarEventListItemSchema)
const groupApiSchema = createApiDataSchema(calendarGroupSchema)
const groupListApiSchema = createApiDataSchema(z.array(calendarGroupSchema))
const subscriptionApiSchema = createApiDataSchema(calendarSubscriptionSchema)
const tokenApiSchema = createApiDataSchema(z.object({ token: z.string() }))
const icsTokenApiSchema = createApiDataSchema(z.object({ icsToken: z.string() }))

const createItemPath = (path: string, id: string) => `${path}/${encodeURIComponent(calendarIdSchema.parse(id))}`

const splitDateRange = ({ startDate, endDate }: DateRange): DateRange[] => {
    const lastDate = addDaysToDateOnly(startDate, MAX_RANGE_DAYS - 1)
    if (endDate <= lastDate) return [{ startDate, endDate }]

    return [{ startDate, endDate: lastDate }, ...splitDateRange({ startDate: addDaysToDateOnly(lastDate, 1), endDate })]
}

const toPeriodBody = ({ startDate, endDate, startTime, endTime, isAllDay }: CalendarEventPeriod) => ({
    startDate,
    endDate: isAllDay ? addDaysToDateOnly(endDate, 1) : endDate,
    startTime: isAllDay ? undefined : startTime,
    endTime: isAllDay ? undefined : endTime,
    isAllDay,
})

/**
 * Reads the events of a period, one item for each occurrence of a recurring event.
 * The hub answers up to 366 days at a time, so a longer period is read in parts. One failed part fails the whole read.
 */
export const getEvents = async (range: DateRange, request = fetchHub) => {
    const parts = await Promise.all(
        splitDateRange(dateRangeSchema.parse(range)).map((part) => request(`${EVENT_PATH}/range`, occurrenceListApiSchema, part)),
    )
    return [...new Map(parts.flat().map((event) => [event.occurrenceId, event])).values()]
}

/** Finds stored events, one page at a time. A recurring event comes back once. Turn it into an occurrence with `toOccurrence` before changing it. */
export const getEventList = async (query: CalendarEventListQuery, request = fetchHub) => request(`${EVENT_PATH}/search`, eventPageApiSchema, query)

/** Reads the stored event. A recurring event comes back once, with the date of its first occurrence. */
export const getEvent = async (id: string, request = fetchHub) => request(createItemPath(`${EVENT_PATH}/detail`, id), eventApiSchema)

export const createEvent = async (values: CalendarEventFormValues) => {
    const { title, description, location, groupId, color, status, ...period } = calendarEventFormSchema.parse(values)

    return clientFetch(createHubUrl(`${EVENT_PATH}/create`), eventApiSchema, {
        method: 'POST',
        body: {
            title,
            description: description || undefined,
            location: location || undefined,
            groupId,
            color,
            status: status?.toUpperCase(),
            ...toPeriodBody(period),
        },
    })
}

/** Saves the changes. Without a target they reach every occurrence, and new dates become those of the first one. */
export const updateEvent = async (id: string, changes: CalendarEventChanges, target?: OccurrenceTarget) =>
    clientFetch(createHubUrl(createItemPath(EVENT_PATH, id)), eventApiSchema, {
        method: 'PATCH',
        body: {
            ...changes,
            status: changes.status?.toUpperCase(),
            ...(changes.startDate === undefined ? {} : toPeriodBody(changes)),
            ...occurrenceTargetSchema.optional().parse(target),
        },
    })

/** Deletes the targeted occurrences, or the whole event without a target. */
export const deleteEvent = async (id: string, target?: OccurrenceTarget) =>
    clientFetch(createHubUrl(createItemPath(EVENT_PATH, id), occurrenceTargetSchema.optional().parse(target)), z.void(), { method: 'DELETE' })

export const getGroups = async (request = fetchHub) => request(GROUP_PATH, groupListApiSchema)

export const createGroup = async (values: CalendarGroupFormValues) =>
    clientFetch(createHubUrl(GROUP_PATH), groupApiSchema, { method: 'POST', body: calendarGroupFormSchema.parse(values) })

export const updateGroup = async (id: string, changes: Partial<Omit<CalendarGroup, 'id' | 'eventCount'>>) =>
    clientFetch(createHubUrl(createItemPath(GROUP_PATH, id)), groupApiSchema, { method: 'PATCH', body: calendarGroupChangesSchema.parse(changes) })

/**
 * Deletes a group. The hub refuses to delete one that has events unless `moveTo` tells where they go.
 * @param moveTo - ID of another group, or `UNGROUPED`
 */
export const deleteGroup = async (id: string, moveTo?: string) =>
    clientFetch(createHubUrl(createItemPath(GROUP_PATH, id), { moveTo: calendarIdSchema.optional().parse(moveTo) }), z.void(), { method: 'DELETE' })

/** Returns `null` only when the hub answers that the visitor has no subscription. Every other failure is thrown. */
export const getSubscription = async (request = fetchHub) => {
    try {
        return await request(SUBSCRIPTION_PATH, subscriptionApiSchema)
    } catch (error) {
        if (isApiError(error) && error.code === SUBSCRIPTION_NOT_FOUND_CODE) return null
        throw error
    }
}

export const createSubscription = async (name?: string) =>
    clientFetch(createHubUrl(SUBSCRIPTION_PATH), subscriptionApiSchema, { method: 'POST', body: { name } })

export const regenerateToken = async () => {
    await clientFetch(createHubUrl(`${SUBSCRIPTION_PATH}/regenerate`), tokenApiSchema, { method: 'POST' })
}

export const regenerateIcsToken = async () => {
    await clientFetch(createHubUrl(`${SUBSCRIPTION_PATH}/regenerate-ics`), icsTokenApiSchema, { method: 'POST' })
}
