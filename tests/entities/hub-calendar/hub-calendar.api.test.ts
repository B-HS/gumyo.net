import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import {
    createEvent,
    createGroup,
    createSubscription,
    deleteEvent,
    deleteGroup,
    getEvent,
    getEventList,
    getEvents,
    getGroups,
    getSubscription,
    regenerateIcsToken,
    regenerateToken,
    updateEvent,
    updateGroup,
} from '@entities/hub-calendar/hub-calendar.api'
import { type CalendarEventChanges, toOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { type OccurrenceTarget, UNGROUPED } from '@entities/hub-calendar/hub-calendar.validate'
import type { HubRequest } from '@shared/api/client-fetch'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const eventResponse = {
    id: 'e1',
    uid: 'e1',
    title: '회의',
    startDate: '2026-03-16',
    endDate: '2026-03-17',
    startTime: null,
    endTime: null,
    isAllDay: true,
    groupId: 'work',
    sequence: 0,
}

const createOccurrenceResponse = (uid: string, startDate: string, endDate: string) => ({
    ...eventResponse,
    uid,
    startDate,
    endDate,
    occurrenceId: `${uid}:${startDate}`,
    occurrenceDate: startDate,
})

const occurrenceResponse = createOccurrenceResponse('e1', '2026-03-16', '2026-03-17')

const groupResponse = { id: 'work', userId: 'u1', name: '업무', color: 'bg-blue-500', sortOrder: 0, isVisible: true }
const group = { id: 'work', name: '업무', color: 'bg-blue-500', sortOrder: 0, isVisible: true }
const subscription = {
    token: 't',
    icsToken: 'i',
    name: null,
    caldavUrl: 'https://hub.test/caldav/t/',
    icsUrl: 'https://hub.test/api/calendar/i',
    isActive: true,
    lastAccessedAt: null,
    createdAt: '2026-03-01T00:00:00.000Z',
}

afterEach(() => {
    mock.restore()
})

describe('일정 조회', () => {
    test('기간을 쿼리로 보내고 쿠키를 함께 보낸다', async () => {
        const calls = stubHub(() => createDataResponse([occurrenceResponse]))

        expect(await getEvents({ startDate: '2026-03-01', endDate: '2026-04-11' })).toMatchObject([{ id: 'e1', endDate: '2026-03-16' }])
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['GET', '/api/calendar/events/range?startDate=2026-03-01&endDate=2026-04-11'],
        ])
        expect(calls[0]?.init.credentials).toBe('include')
    })

    test('시작일과 종료일을 포함해 366일까지는 한 번에 부른다', async () => {
        const calls = stubHub(() => createDataResponse([]))

        await getEvents({ startDate: '2026-01-01', endDate: '2027-01-01' })
        expect(calls).toHaveLength(1)
    })

    test('367일부터 겹치지 않게 나눠 부른다', async () => {
        const calls = stubHub(() => createDataResponse([]))

        await getEvents({ startDate: '2026-01-01', endDate: '2027-01-02' })
        expect(calls.map(({ path }) => path)).toEqual([
            '/api/calendar/events/range?startDate=2026-01-01&endDate=2027-01-01',
            '/api/calendar/events/range?startDate=2027-01-02&endDate=2027-01-02',
        ])
    })

    test('25개월을 나눠 받고, 경계에 걸친 일정은 하나만, 반복 일정의 회차는 모두 남긴다', async () => {
        const crossing = createOccurrenceResponse('crossing', '2026-11-30', '2026-12-04')
        const calls = stubHub(({ path }) => {
            const startDate = new URLSearchParams(path.split('?')[1]).get('startDate') ?? ''
            return createDataResponse([crossing, createOccurrenceResponse('weekly', startDate, startDate)])
        })

        const events = await getEvents({ startDate: '2025-12-01', endDate: '2027-12-31' })
        expect(calls.map(({ path }) => path.split('?')[1])).toEqual([
            'startDate=2025-12-01&endDate=2026-12-01',
            'startDate=2026-12-02&endDate=2027-12-02',
            'startDate=2027-12-03&endDate=2027-12-31',
        ])
        expect(events.map(({ id, startDate }) => [id, startDate])).toEqual([
            ['crossing', '2026-11-30'],
            ['weekly', '2025-12-01'],
            ['weekly', '2026-12-02'],
            ['weekly', '2027-12-03'],
        ])
    })

    test('나눈 요청 하나라도 실패하면 일부만 돌려주지 않는다', async () => {
        stubHub(({ path }) =>
            path.includes('startDate=2025-12-01')
                ? createDataResponse([occurrenceResponse])
                : createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류'),
        )

        await expect(getEvents({ startDate: '2025-12-01', endDate: '2027-12-31' })).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    })

    test('회차 정보가 없는 응답은 실패다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => undefined)
        stubHub(() => createDataResponse([eventResponse]))

        await expect(getEvents({ startDate: '2026-03-01', endDate: '2026-03-31' })).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
        expect(logError).toHaveBeenCalledTimes(1)
    })

    test('틀린 기간은 보내지 않는다', async () => {
        const calls = stubHub(() => createDataResponse([]))

        await expect(getEvents({ startDate: '2026-04-01', endDate: '2026-03-01' })).rejects.toThrow()
        expect(calls).toEqual([])
    })

    test('서버에서는 넘겨받은 요청 함수로 읽는다', async () => {
        const calls = stubHub(() => createDataResponse([]))
        const paths: string[] = []
        const request: HubRequest = async (path, schema, query) => {
            paths.push(`${path} ${JSON.stringify(query)}`)
            return schema.parse({ success: true, data: [] })
        }

        await getEvents({ startDate: '2026-03-01', endDate: '2026-03-31' }, request)
        await getGroups(request)
        expect(paths).toEqual(['/api/calendar/events/range {"startDate":"2026-03-01","endDate":"2026-03-31"}', '/api/calendar/groups undefined'])
        expect(calls).toEqual([])
    })

    test('일정 하나는 ID 를 인코딩해 원본을 읽는다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))

        expect((await getEvent('a/b?c@example.com')).id).toBe('e1')
        expect(calls[0]?.path).toBe('/api/calendar/events/detail/a%2Fb%3Fc%40example.com')
        await expect(getEvent('..')).rejects.toThrow()
        expect(calls).toHaveLength(1)
    })

    test('일정 하나도 서버에서는 넘겨받은 요청 함수로 읽고 만든 시각과 고친 시각을 준다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))
        const times = { createdAt: '2026-03-01T00:00:00.000Z', updatedAt: '2026-03-02T00:00:00.000Z' }
        const request: HubRequest = async (_path, schema) => schema.parse({ success: true, data: { ...eventResponse, ...times } })

        expect(await getEvent('e1', request)).toMatchObject(times)
        expect(calls).toEqual([])
    })
})

describe('일정 검색', () => {
    test('조건을 쿼리로 보내고 원본, 다음 회차, 쪽을 돌려준다', async () => {
        const pagination = { page: 2, limit: 20, total: 21, totalPages: 2 }
        const calls = stubHub(() => Response.json({ success: true, data: [{ ...eventResponse, nextOccurrence: null }], pagination }))

        const query = { q: '회의 & 점심', groupId: UNGROUPED, isRecurring: false, sort: 'start', order: 'asc', page: 2, limit: 20 } as const
        expect(await getEventList(query)).toMatchObject({ data: [{ id: 'e1', endDate: '2026-03-16', nextOccurrence: null }], pagination })
        const url = new URL(calls[0]?.path ?? '', 'https://hub.test')
        expect(url.pathname).toBe('/api/calendar/events/search')
        expect(Object.fromEntries(url.searchParams)).toEqual({
            q: '회의 & 점심',
            groupId: 'none',
            isRecurring: 'false',
            sort: 'start',
            order: 'asc',
            page: '2',
            limit: '20',
        })
    })
})

describe('반복 범위', () => {
    const changes = { startDate: '2026-04-07', endDate: '2026-04-07', isAllDay: true }

    test.each(['one', 'following', 'all'] as const)('%s 와 회차의 날짜를 수정은 본문, 삭제는 쿼리로 보낸다', async (scope) => {
        const calls = stubHub(({ method }) => (method === 'DELETE' ? new Response(null, { status: 204 }) : createDataResponse(eventResponse)))
        const target = { scope, occurrenceDate: '2026-04-06' }

        await updateEvent('e1', changes, target)
        await deleteEvent('e1', target)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/calendar/events/e1', { ...changes, endDate: '2026-04-08', ...target }],
            ['DELETE', `/api/calendar/events/e1?scope=${scope}&occurrenceDate=2026-04-06`, undefined],
        ])
    })

    test('검색으로 찾은 반복 일정은 첫 회차가 아니라 다음 회차를 가리킨다', async () => {
        const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 }
        const found = { ...eventResponse, rrule: { freq: 'WEEKLY' }, nextOccurrence: '2026-04-06' }
        const calls = stubHub(({ method }) =>
            method === 'GET' ? Response.json({ success: true, data: [found], pagination }) : createDataResponse(eventResponse),
        )

        const { data } = await getEventList({ q: '회의' })
        const [occurrence] = data.map((event) => toOccurrence(event, event.nextOccurrence ?? event.startDate))
        await updateEvent('e1', { title: '새 회의' }, { scope: 'one', occurrenceDate: occurrence?.occurrenceDate ?? '' })
        expect(calls[1]?.body).toEqual({ title: '새 회의', scope: 'one', occurrenceDate: '2026-04-06' })
    })

    test('날짜가 틀린 범위는 전체를 바꾸는 요청으로 나가지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))
        const target: OccurrenceTarget = { scope: 'one', occurrenceDate: '' }

        await expect(updateEvent('e1', changes, target)).rejects.toThrow()
        await expect(deleteEvent('e1', target)).rejects.toThrow()
        expect(calls).toEqual([])
    })
})

describe('일정 검색', () => {
    test('조건을 쿼리로 보내고 원본, 다음 회차, 쪽을 돌려준다', async () => {
        const pagination = { page: 2, limit: 20, total: 21, totalPages: 2 }
        const calls = stubHub(() => Response.json({ success: true, data: [{ ...eventResponse, nextOccurrence: null }], pagination }))

        const query = { q: '회의 & 점심', groupId: UNGROUPED, isRecurring: false, sort: 'start', order: 'asc', page: 2, limit: 20 } as const
        expect(await getEventList(query)).toMatchObject({ data: [{ id: 'e1', endDate: '2026-03-16', nextOccurrence: null }], pagination })
        const url = new URL(calls[0]?.path ?? '', 'https://hub.test')
        expect(url.pathname).toBe('/api/calendar/events/search')
        expect(Object.fromEntries(url.searchParams)).toEqual({
            q: '회의 & 점심',
            groupId: 'none',
            isRecurring: 'false',
            sort: 'start',
            order: 'asc',
            page: '2',
            limit: '20',
        })
    })
})

describe('반복 범위', () => {
    const changes = { startDate: '2026-04-07', endDate: '2026-04-07', isAllDay: true }

    test.each(['one', 'following', 'all'] as const)('%s 와 회차의 날짜를 수정은 본문, 삭제는 쿼리로 보낸다', async (scope) => {
        const calls = stubHub(({ method }) => (method === 'DELETE' ? new Response(null, { status: 204 }) : createDataResponse(eventResponse)))
        const target = { scope, occurrenceDate: '2026-04-06' }

        await updateEvent('e1', changes, target)
        await deleteEvent('e1', target)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/calendar/events/e1', { ...changes, endDate: '2026-04-08', ...target }],
            ['DELETE', `/api/calendar/events/e1?scope=${scope}&occurrenceDate=2026-04-06`, undefined],
        ])
    })

    test('검색으로 찾은 반복 일정은 첫 회차가 아니라 다음 회차를 가리킨다', async () => {
        const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 }
        const found = { ...eventResponse, rrule: { freq: 'WEEKLY' }, nextOccurrence: '2026-04-06' }
        const calls = stubHub(({ method }) =>
            method === 'GET' ? Response.json({ success: true, data: [found], pagination }) : createDataResponse(eventResponse),
        )

        const { data } = await getEventList({ q: '회의' })
        const [occurrence] = data.map((event) => toOccurrence(event, event.nextOccurrence ?? event.startDate))
        await updateEvent('e1', { title: '새 회의' }, { scope: 'one', occurrenceDate: occurrence?.occurrenceDate ?? '' })
        expect(calls[1]?.body).toEqual({ title: '새 회의', scope: 'one', occurrenceDate: '2026-04-06' })
    })

    test('날짜가 틀린 범위는 전체를 바꾸는 요청으로 나가지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))
        const target: OccurrenceTarget = { scope: 'one', occurrenceDate: '' }

        await expect(updateEvent('e1', changes, target)).rejects.toThrow()
        await expect(deleteEvent('e1', target)).rejects.toThrow()
        expect(calls).toEqual([])
    })
})

describe('일정 만들기', () => {
    const values = { title: ' 회의 ', description: '', location: '', startDate: '2026-12-31', endDate: '2026-12-31', groupId: null, isAllDay: true }

    test('종일 일정은 끝 날짜에 하루를 더하고 시각을 보내지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))

        await createEvent({ ...values, startTime: '09:00', endTime: '10:00', status: 'tentative' })
        expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
            {
                method: 'POST',
                path: '/api/calendar/events/create',
                body: { title: '회의', startDate: '2026-12-31', endDate: '2027-01-01', isAllDay: true, groupId: null, status: 'TENTATIVE' },
            },
        ])
    })

    test('시각이 있는 일정은 끝 날짜를 그대로 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))

        await createEvent({ ...values, isAllDay: false, startTime: '09:00', endTime: '10:00' })
        expect(calls[0]?.body).toMatchObject({ endDate: '2026-12-31', startTime: '09:00', endTime: '10:00', isAllDay: false })
    })

    test('설명, 장소, 그룹, 색을 함께 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))
        const details = { description: '팀 주간 회의', location: '회의실 A', groupId: 'work', color: 'bg-blue-500' }

        await createEvent({ ...values, ...details })
        expect(calls[0]?.body).toMatchObject(details)
    })

    test('검사에 걸린 값은 보내지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(eventResponse))

        await expect(createEvent({ ...values, title: ' ' })).rejects.toThrow()
        expect(calls).toEqual([])
    })
})

describe('일정 수정', () => {
    const readUpdateBody = async (changes: CalendarEventChanges) => {
        const calls = stubHub(() => createDataResponse(eventResponse))
        await updateEvent('e1', changes)
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['PATCH', '/api/calendar/events/e1']])
        return calls[0]?.body
    }

    test('막대를 끌어 옮긴 종일 일정에는 그룹과 시각 키가 없다', async () => {
        expect(await readUpdateBody({ startDate: '2026-03-16', endDate: '2026-03-16', isAllDay: true })).toEqual({
            startDate: '2026-03-16',
            endDate: '2026-03-17',
            isAllDay: true,
        })
    })

    test('막대를 끌어 옮긴 시각 일정에는 시각 키가 없다', async () => {
        expect(await readUpdateBody({ startDate: '2026-03-16', endDate: '2026-03-17', isAllDay: false })).toEqual({
            startDate: '2026-03-16',
            endDate: '2026-03-17',
            isAllDay: false,
        })
    })

    test('그룹을 전달하면 그대로 포함한다', async () => {
        expect(await readUpdateBody({ groupId: 'work' })).toEqual({ groupId: 'work' })
    })

    test('그룹 해제는 null 로 보낸다', async () => {
        expect(await readUpdateBody({ groupId: null })).toEqual({ groupId: null })
    })

    test('비운 설명과 장소는 빈 문자열로, 상태는 대문자로 보낸다', async () => {
        expect(await readUpdateBody({ description: '', location: '', status: 'cancelled' })).toEqual({
            description: '',
            location: '',
            status: 'CANCELLED',
        })
    })
})

describe('삭제', () => {
    test('본문 없는 204 를 성공으로 본다', async () => {
        const calls = stubHub(() => new Response(null, { status: 204 }))

        await deleteEvent('e1')
        await deleteGroup('work')
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['DELETE', '/api/calendar/events/e1'],
            ['DELETE', '/api/calendar/groups/work'],
        ])
    })

    test('그룹의 일정을 옮길 곳을 함께 보낸다', async () => {
        const calls = stubHub(() => new Response(null, { status: 204 }))

        await deleteGroup('work', 'home')
        await deleteGroup('work', UNGROUPED)
        await expect(deleteGroup('work', '')).rejects.toThrow()
        expect(calls.map(({ path }) => path)).toEqual(['/api/calendar/groups/work?moveTo=home', '/api/calendar/groups/work?moveTo=none'])
    })

    test('일정이 든 그룹의 삭제 거절은 실패다', async () => {
        stubHub(() => createErrorResponse(409, 'CALENDAR_GROUP_HAS_EVENTS', '이벤트가 있는 그룹은 삭제할 수 없습니다'))

        await expect(deleteGroup('work')).rejects.toMatchObject({ code: 'CALENDAR_GROUP_HAS_EVENTS', status: 409 })
    })
})

describe('그룹', () => {
    test('계약에 있는 항목만 남긴다', async () => {
        stubHub(() => createDataResponse([groupResponse]))

        expect(await getGroups()).toEqual([group])
    })

    test('일정 수가 오면 남긴다', async () => {
        stubHub(() => createDataResponse([{ ...groupResponse, eventCount: 3 }]))

        expect(await getGroups()).toEqual([{ ...group, eventCount: 3 }])
    })

    test('만들 때와 고칠 때 검사한 값을 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(groupResponse))

        await createGroup({ name: ' 업무 ', color: 'bg-blue-500' })
        await updateGroup('work', { isVisible: false })
        await updateGroup('work', { name: ' 개인 ' })
        await expect(updateGroup('work', { name: '' })).rejects.toThrow()
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['POST', '/api/calendar/groups', { name: '업무', color: 'bg-blue-500' }],
            ['PATCH', '/api/calendar/groups/work', { isVisible: false }],
            ['PATCH', '/api/calendar/groups/work', { name: '개인' }],
        ])
    })
})

describe('구독', () => {
    test('이름 없는 구독을 받는다', async () => {
        stubHub(() => createDataResponse(subscription))

        expect(await getSubscription()).toEqual(subscription)
    })

    test('꺼진 구독과 마지막으로 읽은 때를 받는다', async () => {
        const inactive = { ...subscription, isActive: false, lastAccessedAt: '2026-03-02T00:00:00.000Z' }
        stubHub(() => createDataResponse(inactive))

        expect(await getSubscription()).toEqual(inactive)
    })

    test('구독이 없다는 코드만 null 로 바꾼다', async () => {
        stubHub(() => createErrorResponse(404, 'CALENDAR_SUBSCRIPTION_NOT_FOUND', '캘린더 구독을 찾을 수 없습니다'))
        expect(await getSubscription()).toBeNull()

        mock.restore()
        stubHub(() => createErrorResponse(404, 'NOT_FOUND', '없다'))
        await expect(getSubscription()).rejects.toMatchObject({ code: 'NOT_FOUND' })
    })

    test('만들기와 토큰 재발급', async () => {
        const calls = stubHub(() => createDataResponse(subscription))

        await createSubscription('내 캘린더')
        await createSubscription()
        expect(await regenerateToken()).toBeUndefined()
        expect(await regenerateIcsToken()).toBeUndefined()
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['POST', '/api/calendar/subscription', { name: '내 캘린더' }],
            ['POST', '/api/calendar/subscription', {}],
            ['POST', '/api/calendar/subscription/regenerate', undefined],
            ['POST', '/api/calendar/subscription/regenerate-ics', undefined],
        ])
    })
})
