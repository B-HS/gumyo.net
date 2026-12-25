import { z } from 'zod'
import { EVENT_STATUSES, occurrenceTargetSchema, UNGROUPED } from '@entities/hub-calendar/hub-calendar.validate'
import { EVENT_COLORS } from '@shared/constants/event-color'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { addDaysToDateOnly, countDaysBetweenDateOnly, getTodayDateOnly, isDateOnly } from '@shared/lib/date-only'
import { createScopedState, type MockApi, type MockRequest, respond, respondEmpty, respondError } from './mock-route'

const DAYS_PER_FREQUENCY = { DAILY: 1, WEEKLY: 7 } as const
const MAX_RANGE_DAYS = 366
const SEARCH_DAYS_AHEAD = 731
const MAX_SEARCH_LIMIT = 500
const LONG_TEXT_LENGTH = 480
const EVENTS_PATH = '/api/calendar/events'
const GROUPS_PATH = '/api/calendar/groups'
const SUBSCRIPTION_PATH = '/api/calendar/subscription'
const PUBLIC_URL = 'http://hub.calendar.localhost'

const GROUP_NAMES = ['업무', '개인', '가족', '운동', '공부', '여행', '프로젝트', '취미', '기타']
const GROUP_IDS = ['work', 'personal', 'family', 'sports', 'study', 'trip', 'project', 'hobby', 'etc']
const LONG_GROUP_NAME = '이 그룹 이름은 정확히 오십 자까지 채워서 사이드바 줄임표를 확인하는 긴 이름입니다 끝끝끝'
const LONG_TITLE = '아주 긴 제목의 일정입니다 월 그리드 막대 안에서 줄임표로 잘리는지 그리고 상세 팝오버에서 줄바꿈이 되는지 확인하기 위한 제목 끝'
const LONG_DESCRIPTION = '긴 설명입니다. '.repeat(60).slice(0, LONG_TEXT_LENGTH)

const dateSchema = z.string().refine(isDateOnly)
const statusSchema = z
    .string()
    .transform((status) => status.toLowerCase())
    .pipe(z.enum(EVENT_STATUSES))

const eventFieldsSchema = z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    location: z.string().optional(),
    startDate: dateSchema,
    endDate: dateSchema,
    startTime: z.string().nullish(),
    endTime: z.string().nullish(),
    isAllDay: z.boolean(),
    groupId: z.string().nullable().default(null),
    color: z.string().optional(),
    status: statusSchema.optional(),
})
const eventChangesSchema = eventFieldsSchema.extend({ groupId: z.string().nullable() }).partial()
const groupChangesSchema = z.object({ name: z.string().min(1), color: z.string().min(1), sortOrder: z.number(), isVisible: z.boolean() }).partial()
const newGroupSchema = groupChangesSchema.required({ name: true, color: true })
const searchSchema = z.object({
    q: z.string().default(''),
    groupId: z.string().optional(),
    from: dateSchema.default('0000-01-01'),
    to: dateSchema.default('9999-12-31'),
    isRecurring: z.stringbool().optional(),
    sort: z.enum(['start', 'created', 'updated']).default('start'),
    order: z.enum(['asc', 'desc']).default('asc'),
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(MAX_SEARCH_LIMIT).default(20),
})

type EventFields = z.output<typeof eventFieldsSchema>
type Recurrence = { freq: keyof typeof DAYS_PER_FREQUENCY; interval: number; until?: string }
type EventRow = EventFields & {
    uid: string
    rrule?: Recurrence
    excludedDates: string[]
    changedDates: Map<string, z.output<typeof eventChangesSchema>>
}
type GroupRow = { id: string; name: string; color: string; sortOrder: number; isVisible: boolean }
type CalendarState = {
    today: string
    events: EventRow[]
    groups: GroupRow[]
    subscription: { token: string; icsToken: string; name: string | null }
    isSubscriptionCreated: boolean
}

const getToday = () => getTodayDateOnly(KST_TIME_ZONE)

const getMonthStart = (date: string, offset = 0) => {
    const [year = 0, month = 1] = date.split('-').map(Number)
    return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10)
}

const createGroups = (): GroupRow[] => [
    ...GROUP_IDS.map((id, index) => ({
        id: `grp-${id}`,
        name: GROUP_NAMES[index] ?? id,
        color: EVENT_COLORS[index] ?? EVENT_COLORS[0],
        sortOrder: index,
        isVisible: true,
    })),
    { id: 'grp-hidden', name: '숨긴 그룹', color: 'bg-purple-500', sortOrder: 9, isVisible: false },
    { id: 'grp-long-name', name: LONG_GROUP_NAME, color: 'bg-blue-500', sortOrder: 10, isVisible: true },
    { id: 'grp-fallback-color', name: '팔레트 밖 색', color: 'bg-teal-500', sortOrder: 11, isVisible: true },
    { id: 'grp-empty', name: '빈 그룹', color: 'bg-red-500', sortOrder: 12, isVisible: true },
]

const createEvents = (today: string): EventRow[] => {
    const monthStart = getMonthStart(today)
    const nextMonth = getMonthStart(today, 1)
    const todayOfMonth = countDaysBetweenDateOnly(monthStart, today) + 1
    const day = (dayOfMonth: number) => addDaysToDateOnly(monthStart, dayOfMonth < todayOfMonth ? dayOfMonth - 1 : dayOfMonth)
    const events: EventRow[] = []

    const add = (event: Omit<EventFields, 'status'> & Partial<Pick<EventRow, 'status' | 'rrule'>>) =>
        events.push({
            status: 'confirmed',
            ...event,
            uid: `evt-${String(events.length + 1).padStart(3, '0')}`,
            excludedDates: [],
            changedDates: new Map(),
        })
    const addAllDay = (title: string, startDate: string, lastDate: string, group: string | null, extra: Partial<EventRow> = {}) =>
        add({ title, startDate, endDate: addDaysToDateOnly(lastDate, 1), isAllDay: true, groupId: group && `grp-${group}`, ...extra })
    const addTimed = (title: string, date: string, startTime: string, endTime: string, group: string | null, extra: Partial<EventRow> = {}) =>
        add({ title, startDate: date, endDate: date, startTime, endTime, isAllDay: false, groupId: group && `grp-${group}`, ...extra })

    addAllDay('오늘 종일 일정: 시스템 점검일', today, today, null)
    addTimed('팀 스탠드업', today, '10:00', '10:30', 'work', { location: '회의실 A' })
    addTimed('저녁 약속', today, '19:30', '21:00', 'family', { description: '가족 저녁 식사' })
    addAllDay('3일 워크숍', day(4), addDaysToDateOnly(day(4), 2), 'project', { location: '양평 연수원', description: '프로젝트 킥오프 워크숍' })
    addTimed('치과 예약', day(2), '14:00', '15:00', 'personal')
    addTimed('러닝 모임', day(3), '07:00', '08:00', 'sports', { location: '한강공원' })
    addAllDay('독서 모임', day(7), day(7), 'hobby')

    const secondSunday = addDaysToDateOnly(day(8), (7 - new Date(day(8)).getUTCDay()) % 7)
    addAllDay('주 넘김 출장', addDaysToDateOnly(secondSunday, -2), addDaysToDateOnly(secondSunday, 2), 'trip', { location: '부산' })

    const busyDay = today <= day(14) ? day(21) : day(9)
    addTimed('busy 08:00 아침 운동', busyDay, '08:00', '09:00', 'sports')
    addTimed('busy 11:00 고객 미팅', busyDay, '11:00', '12:00', 'work')
    addTimed('busy 15:00 코드 리뷰', busyDay, '15:00', '16:00', 'project')
    addAllDay('busy 종일 행사 A', busyDay, busyDay, 'etc')
    addAllDay('busy 종일 행사 B', busyDay, busyDay, 'study')
    addAllDay('busy 종일 행사 C', busyDay, busyDay, 'hobby')
    addAllDay('busy 종일 행사 D', busyDay, busyDay, null)
    addAllDay('busy 이틀짜리', busyDay, addDaysToDateOnly(busyDay, 1), 'trip')
    addAllDay(`busy ${LONG_TITLE}`, busyDay, busyDay, 'personal')

    addAllDay('월 넘김 연휴(이번 달 끝에서 다음 달 초)', addDaysToDateOnly(nextMonth, -2), addDaysToDateOnly(nextMonth, 1), 'family')
    addAllDay('월 넘김 전월 행사', addDaysToDateOnly(monthStart, -10), addDaysToDateOnly(monthStart, 1), 'work')
    addTimed('다음 달 칸의 일정', addDaysToDateOnly(nextMonth, 2), '09:30', '10:30', 'project')
    addTimed('전월 칸의 일정', addDaysToDateOnly(monthStart, -1), '16:00', '17:00', 'study')
    addTimed(LONG_TITLE, day(12), '13:00', '14:30', 'work', {
        description: LONG_DESCRIPTION,
        location: '서울특별시 강남구 테헤란로 아주 긴 주소 건물 이름 12층 대회의실',
    })
    addTimed('설명이 긴 일정', day(18), '10:00', '11:00', 'study', { description: LONG_DESCRIPTION, location: '온라인' })
    addAllDay('미정 일정', day(24), day(24), 'etc', { status: 'tentative' })
    addAllDay('취소된 일정', day(25), day(25), 'etc', { status: 'cancelled' })
    addTimed('긴 이름 그룹의 일정', day(22), '12:00', '13:00', 'long-name')
    addTimed('팔레트 밖 색 그룹의 일정', day(23), '12:00', '13:00', 'fallback-color')
    addTimed('숨긴 그룹 일정 A', day(12), '09:00', '10:00', 'hidden')
    addAllDay('숨긴 그룹 일정 B', day(13), day(14), 'hidden')
    addTimed('그룹 없는 일정', day(26), '18:00', '19:00', null)
    addTimed('자정을 넘기는 일정', day(27), '22:00', '23:30', 'personal')
    addTimed('매주 회의', day(5), '09:00', '09:30', 'work', { rrule: { freq: 'WEEKLY', interval: 1 } })
    addTimed('끝난 반복 일정', getMonthStart(today, -4), '09:00', '09:30', 'study', {
        rrule: { freq: 'WEEKLY', interval: 1, until: getMonthStart(today, -3) },
    })

    ;[-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].forEach((offset) => {
        const label = `${offset > 0 ? '+' : ''}${offset}개월`
        const month = getMonthStart(today, offset)
        addTimed(`${label} 정기 점검`, addDaysToDateOnly(month, 11), '11:00', '12:00', 'work')
        addAllDay(`${label} 가족 모임`, addDaysToDateOnly(month, 19), addDaysToDateOnly(month, 20), 'family')
    })
    return events
}

const createState = (): CalendarState => {
    const today = getToday()
    return {
        today,
        events: createEvents(today),
        groups: createGroups(),
        subscription: { token: 'mock-caldav-token-0123456789abcdef', icsToken: 'mock-ics-token-fedcba9876543210', name: '내 캘린더' },
        isSubscriptionCreated: false,
    }
}

const states = createScopedState(createState)

const createId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`

const toEventBody = ({ excludedDates: _excluded, changedDates: _changed, ...event }: EventRow) => event

const listDates = ({ startDate, rrule, excludedDates }: EventRow, lastDate: string) => {
    if (rrule === undefined) return startDate <= lastDate ? [startDate] : []

    const step = DAYS_PER_FREQUENCY[rrule.freq] * rrule.interval
    const end = rrule.until !== undefined && rrule.until < lastDate ? rrule.until : lastDate
    const count = Math.floor(countDaysBetweenDateOnly(startDate, end) / step) + 1
    return Array.from({ length: Math.max(count, 0) }, (_, index) => addDaysToDateOnly(startDate, index * step)).filter(
        (date) => !excludedDates.includes(date),
    )
}

const listOccurrences = (event: EventRow, firstDate: string, lastDate: string) => {
    const length = countDaysBetweenDateOnly(event.startDate, event.endDate)
    return listDates(event, lastDate)
        .map((date) => ({
            ...toEventBody(event),
            startDate: date,
            endDate: addDaysToDateOnly(date, length),
            occurrenceId: `${event.uid}:${date}`,
            occurrenceDate: date,
            ...event.changedDates.get(date),
        }))
        .filter(({ startDate, endDate, isAllDay }) => startDate <= lastDate && (isAllDay ? endDate > firstDate : endDate >= firstDate))
}

const answerRange = ({ query, switches }: MockRequest, { events }: CalendarState) => {
    const range = z.object({ startDate: dateSchema, endDate: dateSchema }).safeParse(Object.fromEntries(query))
    if (!range.success) return respondError(400, 'VALIDATION_ERROR')

    const { startDate, endDate } = range.data
    if (endDate < startDate || countDaysBetweenDateOnly(startDate, endDate) >= MAX_RANGE_DAYS) return respondError(400, 'VALIDATION_ERROR')
    return respond(switches.empty.includes('events') ? [] : events.flatMap((event) => listOccurrences(event, startDate, endDate)))
}

const answerSearch = ({ query }: MockRequest, { events, today }: CalendarState) => {
    const search = searchSchema.safeParse(Object.fromEntries(query))
    if (!search.success) return respondError(400, 'VALIDATION_ERROR')

    const { q, groupId, from, to, isRecurring, sort, order, page, limit } = search.data
    const keyword = q.toLowerCase()
    const direction = order === 'asc' ? 1 : -1
    const isFound = (event: EventRow) =>
        [event.title, event.description ?? '', event.location ?? ''].some((text) => text.toLowerCase().includes(keyword)) &&
        (groupId === undefined || (event.groupId ?? UNGROUPED) === groupId) &&
        (isRecurring === undefined || (event.rrule !== undefined) === isRecurring) &&
        (event.rrule?.until ?? (event.rrule ? to : event.endDate)) >= from &&
        event.startDate <= to
    const found = events
        .filter(isFound)
        .toSorted((a, b) => direction * (sort === 'start' ? a.startDate.localeCompare(b.startDate) : events.indexOf(a) - events.indexOf(b)))
    const data = found.slice((page - 1) * limit, page * limit).map((event) => ({
        ...toEventBody(event),
        nextOccurrence: listDates(event, addDaysToDateOnly(today, SEARCH_DAYS_AHEAD)).find((date) => date >= today) ?? null,
    }))
    return Response.json({ success: true, data, pagination: { page, limit, total: found.length, totalPages: Math.ceil(found.length / limit) } })
}

const answerNewEvent = ({ body }: MockRequest, { events }: CalendarState) => {
    const fields = eventFieldsSchema.safeParse(body)
    if (!fields.success) return respondError(400, 'VALIDATION_ERROR')

    const event: EventRow = { status: 'confirmed', ...fields.data, uid: createId('evt'), excludedDates: [], changedDates: new Map() }
    events.push(event)
    return respond(toEventBody(event))
}

const hasOccurrence = (event: EventRow, date: string) => listDates(event, date).includes(date)

const respondUnknownOccurrence = () => respondError(400, 'VALIDATION_ERROR', { fields: [{ path: 'occurrenceDate', message: 'invalid value' }] })

const endBefore = (event: EventRow, date: string) => {
    if (event.rrule) event.rrule = { ...event.rrule, until: addDaysToDateOnly(date, -1) }
}

const answerEventChange = ({ body }: MockRequest, state: CalendarState, event: EventRow) => {
    const changes = eventChangesSchema.safeParse(body)
    if (!changes.success) return respondError(400, 'VALIDATION_ERROR')

    const target = occurrenceTargetSchema.safeParse(body).data
    if (event.rrule === undefined || target === undefined) {
        Object.assign(event, changes.data)
        return respond(toEventBody(event))
    }

    const { scope, occurrenceDate } = target
    if (!hasOccurrence(event, occurrenceDate)) return respondUnknownOccurrence()
    if (scope === 'one') {
        event.changedDates.set(occurrenceDate, { ...event.changedDates.get(occurrenceDate), ...changes.data })
        return respond(toEventBody(event))
    }

    const { startDate, endDate, ...details } = changes.data
    const length = countDaysBetweenDateOnly(event.startDate, event.endDate)
    const shiftedLength = startDate !== undefined && endDate !== undefined ? countDaysBetweenDateOnly(startDate, endDate) : length
    const shift = startDate === undefined ? 0 : countDaysBetweenDateOnly(occurrenceDate, startDate)
    const isWhole = scope === 'all' || occurrenceDate === event.startDate
    const firstDate = addDaysToDateOnly(isWhole ? event.startDate : occurrenceDate, shift)
    const period = { startDate: firstDate, endDate: addDaysToDateOnly(firstDate, shiftedLength) }
    if (isWhole) {
        Object.assign(event, details, period)
        return respond(toEventBody(event))
    }

    const following: EventRow = { ...event, ...details, ...period, uid: createId('evt'), excludedDates: [], changedDates: new Map() }
    endBefore(event, occurrenceDate)
    state.events.push(following)
    return respond(toEventBody(following))
}

const answerEventDelete = ({ query }: MockRequest, state: CalendarState, event: EventRow) => {
    const target = occurrenceTargetSchema.safeParse(Object.fromEntries(query)).data
    if (event.rrule !== undefined && target !== undefined && target.scope !== 'all') {
        const { scope, occurrenceDate } = target
        if (!hasOccurrence(event, occurrenceDate)) return respondUnknownOccurrence()
        if (scope === 'one') event.excludedDates.push(occurrenceDate)
        else endBefore(event, occurrenceDate)
        return respondEmpty()
    }
    state.events = state.events.filter((item) => item !== event)
    return respondEmpty()
}

const answerEvents = (request: MockRequest, state: CalendarState) => {
    const { method, path } = request
    const name = path.slice(EVENTS_PATH.length + 1)
    if (method === 'GET' && name === 'range') return answerRange(request, state)
    if (method === 'GET' && name === 'search') return answerSearch(request, state)
    if (method === 'POST' && name === 'create') return answerNewEvent(request, state)

    const id = name.replace(/^detail\//, '')
    const event = state.events.find(({ uid }) => uid === id)
    if (event === undefined) return respondError(404, 'CALENDAR_EVENT_NOT_FOUND')
    if (method === 'PATCH') return answerEventChange(request, state, event)
    return method === 'DELETE' ? answerEventDelete(request, state, event) : respond(toEventBody(event))
}

const answerGroupDelete = ({ query }: MockRequest, state: CalendarState, group: GroupRow) => {
    const moveTo = query.get('moveTo')
    const events = state.events.filter(({ groupId }) => groupId === group.id)
    if (moveTo === null && events.length > 0) return respondError(409, 'CALENDAR_GROUP_HAS_EVENTS')

    events.forEach((event) => {
        event.groupId = moveTo === UNGROUPED ? null : moveTo
    })
    state.groups = state.groups.filter((item) => item !== group)
    return respondEmpty()
}

const answerGroups = (request: MockRequest, state: CalendarState) => {
    const { method, path, body, switches } = request
    const withCount = (group: GroupRow) => ({ ...group, eventCount: state.events.filter(({ groupId }) => groupId === group.id).length })
    if (path === GROUPS_PATH) {
        if (method === 'GET') return respond(switches.empty.includes('groups') ? [] : state.groups.map(withCount))
        const values = newGroupSchema.safeParse(body)
        if (!values.success) return respondError(400, 'VALIDATION_ERROR')
        const group = { sortOrder: state.groups.length, isVisible: true, ...values.data, id: createId('grp') }
        state.groups.push(group)
        return respond(group)
    }

    const group = state.groups.find(({ id }) => id === path.slice(GROUPS_PATH.length + 1))
    if (group === undefined) return respondError(404, 'CALENDAR_GROUP_NOT_FOUND')
    if (method === 'DELETE') return answerGroupDelete(request, state, group)

    const changes = groupChangesSchema.safeParse(body)
    if (!changes.success) return respondError(400, 'VALIDATION_ERROR')
    return respond(withCount(Object.assign(group, changes.data)))
}

const answerSubscription = ({ method, path, switches }: MockRequest, state: CalendarState) => {
    if (path === SUBSCRIPTION_PATH) {
        if (method === 'POST') state.isSubscriptionCreated = true
        const isMissing = switches.empty.includes('subscription') && !state.isSubscriptionCreated
        if (isMissing) return respondError(404, 'CALENDAR_SUBSCRIPTION_NOT_FOUND')

        const { icsToken } = state.subscription
        return respond({
            ...state.subscription,
            caldavUrl: `${PUBLIC_URL}/caldav/mock-user/`,
            icsUrl: `${PUBLIC_URL}/api/calendar/ics/${icsToken}.ics`,
            isActive: switches.isSubscriptionActive,
            lastAccessedAt: `${state.today}T01:00:00.000Z`,
            createdAt: '2026-01-01T00:00:00.000Z',
        })
    }
    const name = path.endsWith('regenerate-ics') ? 'icsToken' : 'token'
    state.subscription[name] = createId('mock-token')
    return respond({ [name]: state.subscription[name] })
}

export const calendarApi: MockApi = {
    routeNames: [
        [/^\/api\/calendar\/events\/range$/, 'events'],
        [/^\/api\/calendar\/events\/search$/, 'event-search'],
        [/^\/api\/calendar\/events\//, 'event-write'],
        [/^\/api\/calendar\/groups$/, 'groups'],
        [/^\/api\/calendar\/groups\//, 'group-write'],
        [/^\/api\/calendar\/subscription$/, 'subscription'],
        [/^\/api\/calendar\/subscription\//, 'subscription-write'],
    ],
    answer: (request) => {
        const state = states.get(request.switches.scope)
        if (request.path.startsWith(`${EVENTS_PATH}/`)) return answerEvents(request, state)
        if (request.path.startsWith(GROUPS_PATH)) return answerGroups(request, state)
        return request.path.startsWith(SUBSCRIPTION_PATH) ? answerSubscription(request, state) : null
    },
    reset: states.reset,
}
