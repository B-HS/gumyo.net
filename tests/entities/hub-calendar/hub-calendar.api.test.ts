import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
    createEvent,
    createGroup,
    createSubscription,
    deleteEvent,
    deleteGroup,
    getEvent,
    getEvents,
    getGroups,
    getSubscription,
    regenerateIcsToken,
    regenerateToken,
    updateEvent,
    updateGroup,
} from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarEventChanges } from '@entities/hub-calendar/hub-calendar.type'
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

const groupResponse = { id: 'work', userId: 'u1', name: '업무', color: 'bg-blue-500', sortOrder: 0, isVisible: true }
const group = { id: 'work', name: '업무', color: 'bg-blue-500', sortOrder: 0, isVisible: true }
const subscription = { token: 't', icsToken: 'i', name: null, caldavUrl: 'https://hub.test/caldav/t/', icsUrl: 'https://hub.test/api/calendar/i' }

afterEach(() => {
    mock.restore()
})

describe('일정 조회', () => {
    test('기간을 쿼리로 보내고 쿠키를 함께 보낸다', async () => {
        const calls = stubHub(() => createDataResponse([eventResponse]))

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
        const crossing = { ...eventResponse, uid: 'crossing', startDate: '2026-11-30', endDate: '2026-12-04' }
        const calls = stubHub(({ path }) =>
            createDataResponse([crossing, { ...eventResponse, uid: 'weekly', startDate: new URLSearchParams(path.split('?')[1]).get('startDate') }]),
        )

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
            path.includes('startDate=2025-12-01') ? createDataResponse([eventResponse]) : createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류'),
        )

        await expect(getEvents({ startDate: '2025-12-01', endDate: '2027-12-31' })).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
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
