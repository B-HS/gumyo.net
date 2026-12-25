import { z } from 'zod'
import { type CalendarEventFormValues, EVENT_PERIOD_FIELDS, EVENT_STATUSES, isSameFieldValue } from '@entities/hub-calendar/hub-calendar.validate'
import { addDaysToDateOnly, isDateOnly } from '@shared/lib/date-only'

const optionalOf = <Schema extends z.ZodType>(schema: Schema) => z.preprocess((value) => value ?? undefined, schema.optional())

const dateOnlySchema = z.string().refine(isDateOnly)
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

const toInclusiveEndDate = (startDate: string, exclusiveEndDate: string) => {
    const lastDate = addDaysToDateOnly(exclusiveEndDate, -1)
    return lastDate < startDate ? startDate : lastDate
}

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
    })
    .transform(({ uid, ...event }) => ({
        ...event,
        id: uid,
        endDate: event.isAllDay ? toInclusiveEndDate(event.startDate, event.endDate) : event.endDate,
    }))

export type CalendarEvent = z.output<typeof calendarEventSchema>

export type CalendarEventPeriod = Pick<CalendarEvent, (typeof EVENT_PERIOD_FIELDS)[number]>

export type CalendarEventChanges = Partial<Pick<CalendarEvent, 'title' | 'description' | 'location' | 'groupId' | 'color' | 'status'>> &
    (CalendarEventPeriod | { [Key in keyof CalendarEventPeriod]?: never })

export const calendarGroupSchema = z.object({
    id: z.string(),
    name: z.string(),
    color: z.string(),
    sortOrder: z.number().int(),
    isVisible: z.boolean(),
})

export type CalendarGroup = z.output<typeof calendarGroupSchema>

export const calendarSubscriptionSchema = z.object({
    token: z.string(),
    icsToken: z.string(),
    name: z.string().nullable(),
    caldavUrl: z.string(),
    icsUrl: z.string(),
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
