import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
    getAdminCalendarEvents,
    getAdminCalendarGroups,
    getAdminCalendarSubscriptions,
    getDeletedCalendarEvents,
    setCalendarSubscriptionActive,
} from '@entities/gumyo/calendar-admin/calendar-admin.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const NOW = '2026-12-25T00:00:00.000Z'
const owner = { userId: 'u1', userEmail: 'user@example.com' }
const event = {
    uid: 'e1@example.com',
    ...owner,
    timezone: 'America/New_York',
    title: '회의',
    startDate: '2026-12-25',
    endDate: '2026-12-25',
    startTime: '23:30',
    endTime: '23:45',
    isAllDay: false,
    status: 'confirmed',
    isRecurring: false,
    groupId: 'g1',
    groupName: '업무',
    groupColor: '#3b82f6',
    createdAt: NOW,
    updatedAt: NOW,
}

const createPageResponse = (data: unknown[]) =>
    Response.json({ success: true, data, pagination: { page: 1, limit: 20, total: data.length, totalPages: 1 } })

afterEach(() => {
    mock.restore()
})

describe('관리자 일정 목록', () => {
    test('상태는 대문자로, 기간은 날짜 그대로 보낸다', async () => {
        const calls = stubHub(() => createPageResponse([]))

        await getAdminCalendarEvents({ q: '회의', status: 'confirmed', from: '2026-12-01', to: '2026-12-31', page: 2 })
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['GET', '/api/calendar/admin/events?q=%ED%9A%8C%EC%9D%98&status=CONFIRMED&from=2026-12-01&to=2026-12-31&page=2'],
        ])
    })

    test('시각을 바꾸지 않고, 종일 일정의 끝은 마지막 날로 읽는다', async () => {
        const allDay = { ...event, endDate: '2026-12-27', startTime: undefined, endTime: undefined, isAllDay: true }
        stubHub(() => createPageResponse([event, allDay]))

        const { data } = await getAdminCalendarEvents({})
        expect(data.map(({ startTime, endTime, endDate }) => [startTime, endTime, endDate])).toEqual([
            ['23:30', '23:45', '2026-12-25'],
            [undefined, undefined, '2026-12-26'],
        ])
    })

    test('탈퇴한 사용자와 그룹과 상태가 없는 일정을 읽는다', async () => {
        const orphan = { ...event, userEmail: null, timezone: null, status: null, groupId: null, groupName: null, groupColor: null }
        stubHub(() => createPageResponse([orphan]))

        expect((await getAdminCalendarEvents({})).data).toMatchObject([{ userEmail: null, timezone: null, status: null, groupName: null }])
    })

    test('서버가 넘긴 조회 함수를 쓴다', async () => {
        const calls = stubHub(() => createPageResponse([]))
        const paths: string[] = []
        const request: HubRequest = async (path, schema) => {
            paths.push(path)
            return schema.parse({ success: true, data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } })
        }

        await getAdminCalendarEvents({}, request)
        await getAdminCalendarGroups({}, request)
        await getAdminCalendarSubscriptions({}, request)
        await getDeletedCalendarEvents({}, request)
        expect(paths).toEqual(['events', 'groups', 'subscriptions', 'deleted-events'].map((name) => `/api/calendar/admin/${name}`))
        expect(calls).toEqual([])
    })
})

describe('달력 연동', () => {
    test('꺼진 구독만 거른다', async () => {
        const calls = stubHub(() => createPageResponse([]))

        await getAdminCalendarSubscriptions({ isActive: false })
        expect(calls[0]?.path).toBe('/api/calendar/admin/subscriptions?isActive=false')
    })

    test('고른 구독만 끈다', async () => {
        const calls = stubHub(() => createDataResponse({ id: 's/1', isActive: false }))

        expect(await setCalendarSubscriptionActive({ id: 's/1', isActive: false })).toEqual({ id: 's/1', isActive: false })
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/calendar/admin/subscriptions/s%2F1', { isActive: false }],
        ])
    })

    test('경로를 바꾸는 번호는 보내지 않는다', async () => {
        const calls = stubHub(() => createDataResponse({}))

        await expect(setCalendarSubscriptionActive({ id: '..', isActive: true })).rejects.toThrow()
        expect(calls).toEqual([])
    })
})
