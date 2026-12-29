import { z } from 'zod'
import type { CalendarUse } from '@entities/memo/connection/connection.schema'
import { addDaysToDateOnly, countDaysBetweenDateOnly } from '@shared/lib/date-only'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

/** An event as the hub stores it. One without a time ends on the day after its last one. */
export type FakeEvent = {
    uid: string
    title: string
    description: string | null
    location: string | null
    startDate: string
    endDate: string
    startTime: string | null
    endTime: string | null
    isAllDay: boolean
    groupId: string | null
    status: string | null
    color: string | null
    rrule: { freq: 'DAILY' | 'WEEKLY'; count: number } | null
}

export type FakeGroup = { id: string; name: string; color: string; sortOrder: number; isVisible: boolean }

export type FakeConnection = { id: string; pageId: string; kind: string; uid: string; occurrenceDate: string | null; title: string }

export type FakeCalendar = {
    use: CalendarUse
    events: readonly FakeEvent[]
    groups: readonly FakeGroup[]
    connections: readonly FakeConnection[]
}

export const NO_CALENDAR: FakeCalendar = { use: { state: 'off', timeZone: 'Asia/Seoul' }, events: [], groups: [], connections: [] }

const NO_CONTENT = 204
const MADE_AT = '2026-12-30T00:00:00.000Z'
const DAYS_BETWEEN = { DAILY: 1, WEEKLY: 7 } as const

const changesSchema = z
    .object({
        title: z.string(),
        description: z.string().nullable(),
        location: z.string().nullable(),
        startDate: z.string(),
        endDate: z.string(),
        startTime: z.string(),
        endTime: z.string(),
        isAllDay: z.boolean(),
        groupId: z.string().nullable(),
        color: z.string(),
    })
    .partial()
const targetSchema = z.object({ scope: z.enum(['one', 'following', 'all']).optional(), occurrenceDate: z.string().optional() })
const connectionTargetSchema = z.object({ kind: z.literal('event'), uid: z.string(), occurrenceDate: z.string().nullable() })
const newConnectionSchema = connectionTargetSchema.extend({ id: z.string() })
const querySchema = z.object({ targets: z.array(z.string()) })
const clipSchema = z.object({
    page: z.object({ id: z.string(), title: z.string(), parentId: z.string().optional() }),
    target: connectionTargetSchema,
})

export const createFakeEvent = (options: Partial<FakeEvent> & Pick<FakeEvent, 'uid' | 'title' | 'startDate'>): FakeEvent => {
    const isAllDay = options.startTime === undefined
    return {
        description: null,
        location: null,
        endDate: isAllDay ? addDaysToDateOnly(options.startDate, 1) : options.startDate,
        startTime: null,
        endTime: null,
        isAllDay,
        groupId: null,
        status: null,
        color: null,
        rrule: null,
        ...options,
    }
}

/** Every time that an event happens. */
const listOccurrences = (event: FakeEvent) => {
    const length = countDaysBetweenDateOnly(event.startDate, event.endDate)
    const { rrule } = event
    return Array.from({ length: rrule?.count ?? 1 }, (_, index) => {
        const date = rrule === null ? event.startDate : addDaysToDateOnly(event.startDate, index * DAYS_BETWEEN[rrule.freq])
        return { ...event, startDate: date, endDate: addDaysToDateOnly(date, length), occurrenceId: `${event.uid}:${date}`, occurrenceDate: date }
    })
}

type FakeCalendarOptions = {
    calendar: FakeCalendar
    getPageTitle: (pageId: string) => string
    createPage: (page: { id: string; title: string; parentId?: string }) => void
}

/** Plays the calendar of the user, and what memos are connected to. */
export const createFakeMemoCalendar = ({ calendar, getPageTitle, createPage }: FakeCalendarOptions) => {
    const state = { ...calendar, count: 0 }

    const findOccurrence = ({ uid, occurrenceDate }: Pick<FakeConnection, 'uid' | 'occurrenceDate'>) =>
        state.events
            .filter((event) => event.uid === uid)
            .flatMap(listOccurrences)
            .find((occurrence) => occurrenceDate === null || occurrence.occurrenceDate === occurrenceDate)

    const describe = (connection: FakeConnection) => {
        const found = findOccurrence(connection)
        return {
            ...connection,
            title: found?.title ?? connection.title,
            detail: found === undefined ? null : { ...found, isRecurring: found.rrule !== null },
            createdAt: MADE_AT,
        }
    }

    const connect = (pageId: string, { id, ...target }: z.infer<typeof newConnectionSchema>) => {
        const event = findOccurrence(target)
        if (event === undefined) return null
        const connection = { id, pageId, ...target, title: event.title }
        state.connections = [...state.connections, connection]
        return connection
    }

    const change = (event: FakeEvent, body: unknown) => {
        const { scope, occurrenceDate } = targetSchema.parse(body)
        const changes = changesSchema.parse(body)
        const { rrule } = event
        if (rrule === null || scope !== 'one' || occurrenceDate === undefined) {
            const changed = { ...event, ...changes }
            state.events = state.events.map((other) => (other === event ? changed : other))
            return changed
        }
        const single = listOccurrences(event).find((occurrence) => occurrence.occurrenceDate === occurrenceDate)
        state.count += 1
        const split = { ...event, ...single, ...changes, rrule: null, uid: `${event.uid}-${state.count}` }
        state.events = [...state.events, split]
        return split
    }

    const answerEvents = (path: string, method: string, body: unknown, search: URLSearchParams) => {
        if (path === 'range') {
            const [from, to] = [search.get('startDate') ?? '', search.get('endDate') ?? '']
            const found = state.events.flatMap(listOccurrences)
            return createDataResponse(found.filter(({ startDate, endDate }) => startDate <= to && endDate >= from))
        }
        if (path === 'search') {
            const found = state.events.filter(({ title }) => title.includes(search.get('q') ?? ''))
            return Response.json({
                success: true,
                data: found.map((event) => ({ ...event, nextOccurrence: event.startDate })),
                pagination: { page: 1, limit: 30, total: found.length, totalPages: 1 },
            })
        }
        if (path === 'create') {
            state.count += 1
            const event = createFakeEvent({ uid: `new-${state.count}`, title: '', startDate: '', ...changesSchema.parse(body) })
            state.events = [...state.events, event]
            return createDataResponse(event)
        }
        const uid = decodeURIComponent(path.replace(/^detail\//, ''))
        const event = state.events.find((other) => other.uid === uid)
        if (event === undefined) return createErrorResponse(404, 'CALENDAR_EVENT_NOT_FOUND', uid)
        if (method === 'PATCH') return createDataResponse(change(event, body))
        if (method === 'DELETE') {
            state.events = state.events.filter((other) => other !== event)
            return new Response(null, { status: NO_CONTENT })
        }
        return createDataResponse(event)
    }

    /** `null` for an address that has nothing to do with the calendar. */
    const answer = (pathname: string, method: string, body: unknown, search: URLSearchParams) => {
        if (pathname.startsWith('/api/calendar/events/')) return answerEvents(pathname.slice('/api/calendar/events/'.length), method, body, search)
        if (pathname === '/api/calendar/groups') return createDataResponse(state.groups)
        if (pathname === '/api/memo/calendar') return createDataResponse(state.use)
        if (pathname === '/api/memo/clips') {
            const { page, target } = clipSchema.parse(body)
            createPage(page)
            connect(page.id, { id: `clip-${page.id}`, ...target })
            return createDataResponse({ page })
        }
        if (pathname === '/api/memo/connections/query') {
            const { targets } = querySchema.parse(body)
            const found = state.connections.filter(({ uid }) => targets.includes(uid))
            return createDataResponse(
                found.map(({ pageId, ...connection }) => ({
                    ...connection,
                    page: { id: pageId, title: getPageTitle(pageId), icon: null },
                })),
            )
        }
        if (pathname.startsWith('/api/memo/connections/')) {
            state.connections = state.connections.filter(({ id }) => id !== pathname.split('/').at(-1))
            return new Response(null, { status: NO_CONTENT })
        }
        const pageId = /^\/api\/memo\/pages\/([^/]+)\/connections$/.exec(pathname)?.[1]
        if (pageId === undefined) return null
        if (method === 'GET') return createDataResponse(state.connections.filter((connection) => connection.pageId === pageId).map(describe))
        const made = connect(pageId, newConnectionSchema.parse(body))
        return made === null ? createErrorResponse(404, 'CALENDAR_EVENT_NOT_FOUND', pageId) : createDataResponse(describe(made))
    }

    return {
        answer,
        choose: (showsCalendar: boolean) => {
            state.use = { ...state.use, state: showsCalendar ? 'on' : 'off' }
        },
        listEvents: () => state.events,
        listConnections: () => state.connections,
        addEvent: (event: FakeEvent) => {
            state.events = [...state.events, event]
        },
    }
}
