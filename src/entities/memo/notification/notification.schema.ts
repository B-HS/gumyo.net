import { z } from 'zod'
import { repeatSchema } from '@entities/memo/reminder/reminder.schema'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const NOTIFICATION_KINDS = [
    'reminder',
    'mention',
    'comment',
    'reply',
    'reaction',
    'suggestion',
    'invite',
    'access_request',
    'assigned',
    'automation',
    'webhook',
] as const

const text = z.string().nullish().catch(null)

/** What it says depends on its kind. */
const notificationDataSchema = z.looseObject({
    at: isoDateStringSchema.nullish().catch(null),
    text,
    title: text,
    name: text,
    emoji: text,
    failure: text,
    outcome: text,
    blockId: text,
    threadId: text,
    webhookId: text,
    isGranted: z.boolean().nullish().catch(null),
})

export const memoNotificationSchema = z.object({
    id: countSchema,
    /** A kind that the app does not know is `null`. */
    kind: z.enum(NOTIFICATION_KINDS).nullable().catch(null),
    pageId: z.string().nullable(),
    pageTitle: z.string().nullable(),
    scheduleId: z.string().nullable(),
    actor: z.object({ name: z.string() }).nullable().catch(null),
    data: notificationDataSchema.nullable().transform((data) => data ?? {}),
    readAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const memoNotificationListSchema = z.object({
    items: z.array(memoNotificationSchema),
    nextCursor: z.string().nullable(),
    unreadCount: countSchema,
})

/** What is still to ring. A template makes a row instead. */
export const memoScheduleSchema = z.object({
    id: z.string(),
    pageId: z.string(),
    kind: z.enum(['reminder', 'template']),
    startsAt: isoDateStringSchema,
    timeZone: z.string(),
    /** The date of a row that it belongs to. Missing for one in a text. */
    propertyId: z.string().nullish().catch(null),
    repeat: repeatSchema.nullable().catch(null),
    /** Missing when it is over. */
    nextAt: isoDateStringSchema.nullable(),
})

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number]
export type NotificationShelf = 'inbox' | 'unread' | 'archived'
export type MemoNotification = z.output<typeof memoNotificationSchema>
export type MemoNotificationList = z.output<typeof memoNotificationListSchema>
export type MemoSchedule = z.output<typeof memoScheduleSchema>
