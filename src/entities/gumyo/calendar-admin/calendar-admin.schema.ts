import { z } from 'zod'
import { toInclusiveEndDate } from '@entities/hub-calendar/hub-calendar.type'
import { EVENT_STATUSES } from '@entities/hub-calendar/hub-calendar.validate'
import { countSchema, createPathIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import type { SortOrder } from '@shared/gumyo/lib/list-query'
import { isDateOnly } from '@shared/lib/date-only'

const SUBSCRIPTION_ID_MAX_LENGTH = 255

const dateOnlySchema = z.string().refine(isDateOnly)
const optionalTimeSchema = z
    .string()
    .nullish()
    .transform((time) => time ?? undefined)

const ownerFields = { userId: z.string(), userEmail: z.string().nullable() }

export const adminCalendarSubscriptionIdSchema = createPathIdSchema(SUBSCRIPTION_ID_MAX_LENGTH)

/**
 * Reads an event of any user. Its dates and times are those on the clock of the owner, so they must not be moved to another time zone.
 * The hub ends an all-day event on the day after its last day, and the result ends on the last day.
 */
export const adminCalendarEventSchema = z
    .object({
        uid: z.string(),
        ...ownerFields,
        timezone: z.string().nullable(),
        title: z.string(),
        startDate: dateOnlySchema,
        endDate: dateOnlySchema,
        startTime: optionalTimeSchema,
        endTime: optionalTimeSchema,
        isAllDay: z.boolean(),
        status: z.enum(EVENT_STATUSES).nullable(),
        isRecurring: z.boolean(),
        groupId: z.string().nullable(),
        groupName: z.string().nullable(),
        groupColor: z.string().nullable(),
        createdAt: isoDateStringSchema,
        updatedAt: isoDateStringSchema,
    })
    .transform((event) => ({ ...event, endDate: event.isAllDay ? toInclusiveEndDate(event.startDate, event.endDate) : event.endDate }))

export type AdminCalendarEvent = z.output<typeof adminCalendarEventSchema>

export const adminCalendarGroupSchema = z.object({
    id: z.string(),
    ...ownerFields,
    name: z.string(),
    color: z.string(),
    sortOrder: z.number().int(),
    isVisible: z.boolean(),
    eventCount: countSchema,
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export type AdminCalendarGroup = z.output<typeof adminCalendarGroupSchema>

export const adminCalendarSubscriptionSchema = z.object({
    id: z.string(),
    ...ownerFields,
    name: z.string().nullable(),
    isActive: z.boolean(),
    lastAccessedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export type AdminCalendarSubscription = z.output<typeof adminCalendarSubscriptionSchema>

export const deletedCalendarEventSchema = z.object({ uid: z.string(), ...ownerFields, deletedAt: isoDateStringSchema })

export type DeletedCalendarEvent = z.output<typeof deletedCalendarEventSchema>

export const calendarSubscriptionSwitchSchema = z.object({ id: z.string(), isActive: z.boolean() })

type AdminCalendarListQuery = { q?: string; userId?: string; order?: SortOrder; page?: number; limit?: number }

/** `from` and `to` are days such as `2026-12-25` on the clock of the owner. Do not pass them through `toKstRange`. */
export type AdminCalendarEventListQuery = AdminCalendarListQuery & {
    groupId?: string
    status?: (typeof EVENT_STATUSES)[number]
    from?: string
    to?: string
}

export type AdminCalendarGroupListQuery = AdminCalendarListQuery

/** `q` also finds the email of the owner. */
export type AdminCalendarSubscriptionListQuery = AdminCalendarListQuery & { isActive?: boolean }

/** `q` finds the event ID. `from` and `to` are instants, unlike those of the events, so make them with `toKstRange`. */
export type DeletedCalendarEventListQuery = AdminCalendarListQuery & { from?: string; to?: string }
