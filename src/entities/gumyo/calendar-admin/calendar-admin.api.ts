import {
    adminCalendarEventSchema,
    adminCalendarGroupSchema,
    adminCalendarSubscriptionIdSchema,
    adminCalendarSubscriptionSchema,
    calendarSubscriptionSwitchSchema,
    deletedCalendarEventSchema,
    type AdminCalendarEventListQuery,
    type AdminCalendarGroupListQuery,
    type AdminCalendarSubscriptionListQuery,
    type DeletedCalendarEventListQuery,
} from '@entities/gumyo/calendar-admin/calendar-admin.schema'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const ADMIN_PATH = '/api/calendar/admin'
const SUBSCRIPTION_PATH = `${ADMIN_PATH}/subscriptions`

const eventPageApiSchema = createApiPageSchema(adminCalendarEventSchema)
const groupPageApiSchema = createApiPageSchema(adminCalendarGroupSchema)
const subscriptionPageApiSchema = createApiPageSchema(adminCalendarSubscriptionSchema)
const deletedEventPageApiSchema = createApiPageSchema(deletedCalendarEventSchema)
const subscriptionSwitchApiSchema = createApiDataSchema(calendarSubscriptionSwitchSchema)

export const getAdminCalendarEvents = async (query: AdminCalendarEventListQuery, request = fetchHub) =>
    request(`${ADMIN_PATH}/events`, eventPageApiSchema, { ...query, status: query.status?.toUpperCase() })

export const getAdminCalendarGroups = async (query: AdminCalendarGroupListQuery, request = fetchHub) =>
    request(`${ADMIN_PATH}/groups`, groupPageApiSchema, query)

export const getAdminCalendarSubscriptions = async (query: AdminCalendarSubscriptionListQuery, request = fetchHub) =>
    request(SUBSCRIPTION_PATH, subscriptionPageApiSchema, query)

export const getDeletedCalendarEvents = async (query: DeletedCalendarEventListQuery, request = fetchHub) =>
    request(`${ADMIN_PATH}/deleted-events`, deletedEventPageApiSchema, query)

/** Turns the addresses of a calendar off or on. Turning them on makes new ones, so the owner has to register the calendar again. */
export const setCalendarSubscriptionActive = async ({ id, isActive }: { id: string; isActive: boolean }) =>
    clientFetch(
        createHubUrl(`${SUBSCRIPTION_PATH}/${encodeURIComponent(adminCalendarSubscriptionIdSchema.parse(id))}`),
        subscriptionSwitchApiSchema,
        { method: 'PATCH', body: { isActive } },
    )
