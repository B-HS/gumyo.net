import { z } from 'zod'
import { type CalendarEventFormValues, EVENT_PERIOD_FIELDS, EVENT_STATUSES, isSameFieldValue } from '@entities/hub-calendar/hub-calendar.validate'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { addDaysToDateOnly, countDaysBetweenDateOnly, isDateOnly } from '@shared/lib/date-only'

const optionalOf = <Schema extends z.ZodType>(schema: Schema) => z.preprocess((value) => value ?? undefined, schema.optional())

export const dateOnlySchema = z.string().refine(isDateOnly)
const optionalTextSchema = optionalOf(z.string())
const optionalNumberSchema = optionalOf(z.number())

const recurrenceRuleSchema = z.object({
    freq: z.string(),
    interval: optionalNumberSchema,
    count: optionalNumberSchema,
    until: optionalTextSchema,
    byDay: optionalOf(z.array(z.string())),
    byMonth: optionalOf(z.array(z.number())),
    byMonthDay: optionalOf(z.array(z.number())),
})

/** Turns the end of an all-day event of the hub, which is the day after its last day, into that last day. */
export const toInclusiveEndDate = (startDate: string, exclusiveEndDate: string) => {
    const lastDate = addDaysToDateOnly(exclusiveEndDate, -1)
    return lastDate < startDate ? startDate : lastDate
}

/** Gives an event of the hub the day it ends on. The hub ends an all-day event on the day after that one. */
export const withInclusiveEndDate = <Event extends { startDate: string; endDate: string; isAllDay: boolean }>(event: Event) => ({
    ...event,
    endDate: event.isAllDay ? toInclusiveEndDate(event.startDate, event.endDate) : event.endDate,
})

/**
 * Reads an event sent by the hub. The `id` is the hub `uid`, which every occurrence of a recurring event shares.
 * The hub ends an all-day event on the day after its last day, and the result ends on the last day.
 */
export const calendarEventSchema = z
    .object({
        uid: z.string(),
        title: z.string(),
        description: optionalTextSchema,
        location: optionalTextSchema,
        startDate: dateOnlySchema,
        endDate: dateOnlySchema,
        startTime: optionalTextSchema,
        endTime: optionalTextSchema,
        isAllDay: z.boolean(),
        groupId: z.string().nullable(),
        status: optionalOf(z.enum(EVENT_STATUSES)),
        color: optionalTextSchema,
        rrule: optionalOf(recurrenceRuleSchema),
        createdAt: optionalOf(isoDateStringSchema),
        updatedAt: optionalOf(isoDateStringSchema),
    })
    .transform(({ uid, ...event }) => ({ ...withInclusiveEndDate(event), id: uid }))

export type CalendarEvent = z.output<typeof calendarEventSchema>

/**
 * Reads one occurrence out of a period. The hub names each by `occurrenceId`, and `occurrenceDate` tells it which one to change.
 * An answer without them is refused, because a change of one occurrence would otherwise reach the whole recurring event.
 */
export const calendarOccurrenceSchema = calendarEventSchema.and(z.object({ occurrenceId: z.string(), occurrenceDate: dateOnlySchema }))

export type CalendarOccurrence = z.output<typeof calendarOccurrenceSchema>

/** Reads a stored event found by a search. Its dates are those of the first occurrence, and `nextOccurrence` is `null` when all of them are over. */
export const calendarEventListItemSchema = calendarEventSchema.and(z.object({ nextOccurrence: dateOnlySchema.nullable() }))

export type CalendarEventListItem = z.output<typeof calendarEventListItemSchema>

/**
 * Turns a stored event into its occurrence of one day. The end moves by as many days as the start.
 * @param date - a day on which the event begins
 */
export const toOccurrence = (event: CalendarEvent, date: string) => ({
    ...event,
    startDate: date,
    endDate: addDaysToDateOnly(date, countDaysBetweenDateOnly(event.startDate, event.endDate)),
    occurrenceId: `${event.id}:${date}`,
    occurrenceDate: date,
})

export type CalendarEventPeriod = Pick<CalendarEvent, (typeof EVENT_PERIOD_FIELDS)[number]>

export type CalendarEventChanges = Partial<Pick<CalendarEvent, 'title' | 'description' | 'location' | 'groupId' | 'color' | 'status'>> &
    (CalendarEventPeriod | { [Key in keyof CalendarEventPeriod]?: never })

export const calendarGroupSchema = z.object({
    id: z.string(),
    name: z.string(),
    color: z.string(),
    sortOrder: z.number().int(),
    isVisible: z.boolean(),
    eventCount: countSchema.optional(),
})

export type CalendarGroup = z.output<typeof calendarGroupSchema>

export const calendarSubscriptionSchema = z.object({
    token: z.string(),
    icsToken: z.string(),
    name: z.string().nullable(),
    caldavUrl: z.string(),
    icsUrl: z.string(),
    isActive: z.boolean(),
    lastAccessedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export type CalendarSubscription = z.output<typeof calendarSubscriptionSchema>

/** Makes the default values of the edit form. A missing text or time becomes `''`, because an input cannot hold `undefined`. */
export const toCalendarEventFormValues = ({
    title,
    description = '',
    location = '',
    isAllDay,
    startDate,
    endDate,
    startTime = '',
    endTime = '',
    groupId,
    color,
    status,
}: CalendarEvent) => ({ title, description, location, isAllDay, startDate, endDate, startTime, endTime, groupId, color, status })

/**
 * Picks what a saved form has to send. The date, the time and the all-day flag always travel together, so changing one of them sends all of them.
 * Without such a change none of them is sent, because the dates of one occurrence would move the whole recurring event.
 * @param openedWith - values of the moment the form opened, the same ones that `createCalendarEventFormSchema` got. Do not build them again when the event is
 * refetched, because the inputs keep the old values and every field that changed elsewhere would be sent back. Replace them only with the values just saved.
 * @param values - checked form values
 */
export const toCalendarEventChanges = (openedWith: CalendarEventFormValues, values: CalendarEventFormValues): CalendarEventChanges => {
    const { title, description = '', location = '', groupId, color, status, isAllDay, startDate, endDate, startTime, endTime } = values
    const isChanged = (field: keyof CalendarEventFormValues) => !isSameFieldValue(openedWith[field], values[field])
    const details = {
        ...(isChanged('title') && { title }),
        ...(isChanged('description') && { description }),
        ...(isChanged('location') && { location }),
        ...(isChanged('groupId') && { groupId }),
        ...(isChanged('color') && { color }),
        ...(isChanged('status') && { status }),
    }
    if (!EVENT_PERIOD_FIELDS.some(isChanged)) return details

    return { ...details, isAllDay, startDate, endDate, ...(isAllDay ? {} : { startTime, endTime }) }
}
