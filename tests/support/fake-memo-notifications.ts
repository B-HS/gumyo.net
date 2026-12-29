import { z } from 'zod'
import type { MemoNotification, MemoSchedule } from '@entities/memo/notification/notification.schema'
import { repeatSchema } from '@entities/memo/reminder/reminder.schema'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

export type FakeNotification = MemoNotification & { archivedAt: string | null }

const TOLD_AT = '2026-12-29T00:00:00.000Z'
const selectionSchema = z.object({ ids: z.array(z.number()).optional(), value: z.boolean().default(true) })
const snoozeSchema = z.object({ until: z.string() })
const ruleSchema = z.object({ startsAt: z.string(), timeZone: z.string(), repeat: repeatSchema })

export const createMemoNotification = (options: Partial<FakeNotification> & Pick<FakeNotification, 'id'>): FakeNotification => ({
    kind: 'reminder',
    pageId: null,
    pageTitle: null,
    scheduleId: null,
    actor: null,
    data: {},
    readAt: null,
    archivedAt: null,
    createdAt: TOLD_AT,
    ...options,
})

export const createMemoSchedule = (options: Partial<MemoSchedule> & Pick<MemoSchedule, 'id' | 'pageId'>): MemoSchedule => ({
    kind: 'reminder',
    startsAt: TOLD_AT,
    timeZone: 'Asia/Seoul',
    repeat: null,
    nextAt: TOLD_AT,
    ...options,
})

type FakeMemoNotificationsOptions = { notifications: readonly FakeNotification[]; schedules: readonly MemoSchedule[] }

/** Plays how the hub tells the user of something. */
export const createFakeMemoNotifications = ({ notifications: first, schedules: firstSchedules }: FakeMemoNotificationsOptions) => {
    const state: { items: readonly FakeNotification[]; schedules: readonly MemoSchedule[] } = { items: first, schedules: firstSchedules }

    const isInInbox = ({ archivedAt }: FakeNotification) => archivedAt === null
    const countUnread = () => state.items.filter((item) => isInInbox(item) && item.readAt === null).length

    const list = (shelf: string | null) => {
        const items = state.items.filter((item) => {
            if (shelf === 'archived') return !isInInbox(item)
            return isInInbox(item) && (shelf !== 'unread' || item.readAt === null)
        })
        return createDataResponse({ items, nextCursor: null, unreadCount: countUnread() })
    }

    const change = (body: unknown, part: 'readAt' | 'archivedAt') => {
        const { ids, value } = selectionSchema.parse(body)
        state.items = state.items.map((item) => (ids === undefined || ids.includes(item.id) ? { ...item, [part]: value ? TOLD_AT : null } : item))
        return createDataResponse({ unreadCount: countUnread() })
    }

    const finish = (id: string, nextAt: string | null) => {
        const schedule = state.schedules.find((other) => other.id === id)
        if (schedule === undefined) return createErrorResponse(404, 'MEMO_SCHEDULE_NOT_FOUND', id)
        const changed = { ...schedule, nextAt }
        state.schedules = state.schedules.map((other) => (other.id === id ? changed : other))
        state.items = state.items.map((item) => (item.scheduleId === id ? { ...item, archivedAt: TOLD_AT } : item))
        return createDataResponse(changed)
    }

    const repeat = (pageId: string, body: unknown) => {
        const schedule = createMemoSchedule({ ...ruleSchema.parse(body), id: `rule-${pageId}`, pageId, kind: 'template' })
        state.schedules = [...state.schedules.filter(({ id }) => id !== schedule.id), schedule]
        return createDataResponse(schedule)
    }

    const stopRepeating = (pageId: string) => {
        state.schedules = state.schedules.filter(({ id }) => id !== `rule-${pageId}`)
        return createDataResponse(null)
    }

    return {
        getItems: () => state.items,
        getSchedules: () => state.schedules,
        add: (item: FakeNotification) => {
            state.items = [item, ...state.items]
        },
        /** `null` for an address that is about something else. */
        answer: (pathname: string, search: URLSearchParams, method: string, body: unknown): Response | null => {
            const [kind, id, part] = pathname.replace('/api/memo/', '').split('/')
            if (kind === 'notifications' && id === undefined) return list(search.get('state'))
            if (kind === 'notifications') return change(body, id === 'read' ? 'readAt' : 'archivedAt')
            if (kind === 'pages' && id !== undefined && part === 'recurrence') return method === 'DELETE' ? stopRepeating(id) : repeat(id, body)
            if (kind !== 'schedules') return null
            if (id === undefined) return createDataResponse(state.schedules.filter(({ nextAt }) => nextAt !== null))
            return finish(id, part === 'snooze' ? snoozeSchema.parse(body).until : null)
        },
    }
}
