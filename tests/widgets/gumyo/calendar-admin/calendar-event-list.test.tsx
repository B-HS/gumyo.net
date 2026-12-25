import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/calendar/events',
    useRouter: () => ({ push: mock(), replace }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { calendarEventListSchema } = await import('@widgets/gumyo/calendar-admin/calendar-list-query')
const { CalendarEventList } = await import('@widgets/gumyo/calendar-admin/calendar-event-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const EVENT = {
    uid: 'event-1',
    userId: 'user-1',
    userEmail: 'member@example.com',
    timezone: 'America/New_York',
    title: '회의',
    startDate: '2026-12-31',
    endDate: '2027-01-01',
    startTime: '23:30',
    endTime: '00:30',
    isAllDay: false,
    status: 'tentative',
    isRecurring: true,
    groupId: 'group-1',
    groupName: '업무',
    groupColor: '#3b82f6',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}
const HOLIDAY = {
    ...EVENT,
    uid: 'event-2',
    userEmail: null,
    timezone: null,
    title: '휴일',
    startDate: '2026-12-25',
    endDate: '2026-12-26',
    startTime: null,
    endTime: null,
    isAllDay: true,
    status: null,
    isRecurring: false,
    groupId: null,
    groupName: null,
    groupColor: null,
}
const USER = {
    id: 'user-1',
    email: 'member@example.com',
    name: '회원',
    image: null,
    roles: ['user'],
    banned: false,
    banReason: null,
    banExpires: null,
    timezone: 'Asia/Seoul',
    storageQuotaBytes: 1024,
    storageUsedBytes: 0,
    lastSessionAt: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    emailVerified: true,
}
const USAGE = { storageUsedBytes: 0, mailAccounts: 0, events: 0, assets: 0, comments: 0 }

const openList = (search: string, events: readonly unknown[]) => {
    const calls = stubHub(({ path }) =>
        path.startsWith('/api/admin/users/')
            ? createDataResponse({ user: USER, accounts: [], usage: USAGE })
            : Response.json({ success: true, data: events, pagination: { page: 1, limit: 20, total: events.length, totalPages: 1 } }),
    )
    render(
        <TooltipProvider>
            <CalendarEventList query={parseListQuery(calendarEventListSchema, search)} canListUsers={false} canOpenUsers />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const findRow = async (title: string) => (await screen.findByText(title)).closest('tr')?.textContent

beforeEach(() => replace.mockClear())
afterEach(() => mock.restore())

test('시각은 사용자의 시계 값 그대로 적고, 종일은 마지막 날까지 날짜만 적는다', async () => {
    openList('', [EVENT, HOLIDAY])

    const row = await findRow('회의')
    expect(row).toContain('2026.12.31 23:30 – 2027.01.01 00:30')
    expect(row).toContain('America/New_York')
    expect(row).toContain('업무#3b82f6')
    expect(row).toContain('미정')

    const holiday = await findRow('휴일')
    expect(holiday).toContain('2026.12.25그룹 없음')
    expect(holiday).toContain('알 수 없는 사용자')
})

test('기간은 날짜만 보내고, 결과가 없어도 고른 사용자의 이메일이 조건에 남는다', async () => {
    const calls = openList('userId=user-1&groupId=group-1&status=confirmed&from=2026-01-01&to=2026-01-31&sort=start&order=asc', [])

    await screen.findByText('조건에 맞는 항목이 없습니다')
    expect(await screen.findByText(/member@example\.com/)).toBeDefined()

    const search = calls.find(({ path }) => path.startsWith('/api/calendar/admin/events'))?.path.split('?')[1]
    expect(Object.fromEntries(new URLSearchParams(search))).toEqual({
        userId: 'user-1',
        groupId: 'group-1',
        status: 'CONFIRMED',
        from: '2026-01-01',
        to: '2026-01-31',
        order: 'asc',
        page: '1',
    })
    expect(['상태', '사용자', '그룹', '기간'].every((name) => screen.getByRole('link', { name: `${name} 조건 빼기` }))).toBe(true)
})
