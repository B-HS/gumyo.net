import { z } from 'zod'
import { memoNotificationListSchema, memoScheduleSchema, type NotificationShelf } from '@entities/memo/notification/notification.schema'
import type { MemoRepeat } from '@entities/memo/reminder/reminder.schema'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const PAGE_SIZE = 30

/** Without `ids` it is about all of them, and with `value: false` it takes back. */
type NotificationSelection = { ids?: readonly number[]; value?: boolean }

/** When a template makes its first row, and how often another one. */
export type TemplateRule = { startsAt: string; timeZone: string; repeat: MemoRepeat }

const createRecurrenceUrl = (templateId: string) => createHubUrl(`/api/memo/pages/${encodeURIComponent(templateId)}/recurrence`)

const listSchema = createApiDataSchema(memoNotificationListSchema)
const unreadSchema = createApiDataSchema(z.object({ unreadCount: countSchema }))
const schedulesSchema = createApiDataSchema(z.array(memoScheduleSchema))
const scheduleSchema = createApiDataSchema(memoScheduleSchema)

const createScheduleUrl = (id: string, part: string) => createHubUrl(`/api/memo/schedules/${encodeURIComponent(id)}/${part}`)

export const notificationApi = {
    list: (state: NotificationShelf, cursor: string, signal?: AbortSignal) =>
        clientFetch(createHubUrl('/api/memo/notifications', { state, cursor: cursor || undefined, limit: PAGE_SIZE }), listSchema, { signal }),
    read: (selection: NotificationSelection) =>
        clientFetch(createHubUrl('/api/memo/notifications/read'), unreadSchema, { method: 'POST', body: selection }),
    archive: (selection: NotificationSelection) =>
        clientFetch(createHubUrl('/api/memo/notifications/archive'), unreadSchema, { method: 'POST', body: selection }),
    listSchedules: (signal?: AbortSignal) => clientFetch(createHubUrl('/api/memo/schedules'), schedulesSchema, { signal }),
    /** Ends it, or only this time when it repeats. */
    complete: (scheduleId: string) => clientFetch(createScheduleUrl(scheduleId, 'complete'), scheduleSchema, { method: 'POST' }),
    snooze: (scheduleId: string, until: string) =>
        clientFetch(createScheduleUrl(scheduleId, 'snooze'), scheduleSchema, { method: 'POST', body: { until } }),
    /** Lets a template make rows by itself. */
    repeatTemplate: (templateId: string, rule: TemplateRule) =>
        clientFetch(createRecurrenceUrl(templateId), scheduleSchema, { method: 'PUT', body: rule }),
    stopTemplate: (templateId: string) => clientFetch(createRecurrenceUrl(templateId), z.unknown(), { method: 'DELETE' }),
}
