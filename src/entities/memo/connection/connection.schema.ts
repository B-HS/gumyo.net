import { z } from 'zod'
import { toInclusiveEndDate } from '@entities/hub-calendar/hub-calendar.type'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** Whether the calendar shows up among the memos. With `ask` the user has never had an event, so the app asks first. */
export const calendarUseSchema = z.object({
    state: z.enum(['on', 'off', 'ask']),
    /** Where the clocks of the events are. */
    timeZone: z.string(),
})

export type CalendarUse = z.output<typeof calendarUseSchema>

const text = z
    .string()
    .nullish()
    .transform((value) => value ?? null)

/** What there is to see of an event. The hub ends one without a time on the day after its last one, and the result ends on the last one. */
const eventDetailSchema = z
    .object({
        startDate: z.string(),
        endDate: z.string(),
        startTime: text,
        endTime: text,
        isAllDay: z.boolean(),
        isRecurring: z.boolean(),
        location: text,
        color: text,
        groupId: text,
    })
    .transform((detail) => ({ ...detail, endDate: detail.isAllDay ? toInclusiveEndDate(detail.startDate, detail.endDate) : detail.endDate }))

const eventTargetSchema = z.object({
    kind: z.literal('event'),
    uid: z.string(),
    /** The day on which one repetition begins. Without it all of them are meant. */
    occurrenceDate: text,
})

/** What a page has to do with another part of the hub. Only whoever made it sees it. */
export const memoConnectionSchema = eventTargetSchema.extend({
    id: z.string(),
    pageId: z.string(),
    /** What it was called last. */
    title: z.string(),
    /** `null` when it is gone. */
    detail: eventDetailSchema.nullable(),
    createdAt: isoDateStringSchema,
})

/** A page that something is connected to, for those who look at the other end. */
export const connectedPageSchema = eventTargetSchema.extend({
    id: z.string(),
    page: z.object({ id: z.string(), title: z.string() }),
})

/** Leaves out what the app does not know yet. */
export const createKnownListSchema = <Item extends z.ZodType>(schema: Item) =>
    z.array(z.unknown()).transform((items) =>
        items.flatMap((item) => {
            const known = schema.safeParse(item)
            return known.success ? [known.data] : []
        }),
    )

export type EventTarget = { kind: 'event'; uid: string; occurrenceDate: string | null }
export type MemoConnection = z.output<typeof memoConnectionSchema>
export type ConnectedPage = z.output<typeof connectedPageSchema>
export type EventDetail = z.output<typeof eventDetailSchema>
