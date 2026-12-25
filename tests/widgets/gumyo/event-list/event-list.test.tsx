import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/calendar/events',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { showError, showSuccess } = setUpFakeToast()
const { addDaysToDateOnly, getTodayDateOnly } = await import('@shared/lib/date-only')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { eventListSchema } = await import('@widgets/gumyo/event-list/event-list-query')
const { EventList } = await import('@widgets/gumyo/event-list/event-list.client')

const TIMEZONE = 'Pacific/Kiritimati'
const HOLIDAY = {
    uid: 'a/b@google.com',
    title: '휴가',
    startDate: '2026-12-24',
    endDate: '2026-12-26',
    isAllDay: true,
    groupId: 'work',
    rrule: { freq: 'WEEKLY', byDay: ['MO'] },
    nextOccurrence: '2027-01-04',
}
const MEETING = {
    uid: 'meeting',
    title: '회의',
    startDate: '2026-12-01',
    endDate: '2026-12-01',
    startTime: '09:00',
    endTime: '10:00',
    isAllDay: false,
    groupId: null,
    nextOccurrence: null,
}
const GROUPS = [
    { id: 'hidden', name: '숨김', color: 'bg-red-500', sortOrder: 0, isVisible: false },
    { id: 'work', name: '업무', color: 'bg-blue-500', sortOrder: 1, isVisible: true },
]

const openList = ({ search = '', groups = GROUPS, isRefused = false }: { search?: string; groups?: typeof GROUPS; isRefused?: boolean } = {}) => {
    const events = [HOLIDAY, MEETING]
    const calls = stubHub(({ method, path }) => {
        if (method === 'POST') return isRefused ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : createDataResponse(MEETING)
        if (path.startsWith('/api/calendar/groups')) return createDataResponse(groups)
        return Response.json({ success: true, data: events, pagination: { page: 1, limit: 20, total: events.length, totalPages: 1 } })
    })
    render(
        <TooltipProvider>
            <EventList query={parseListQuery(eventListSchema, search)} timezone={TIMEZONE} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const openDialog = async () => {
    await screen.findByText('휴가')
    const button = screen.getByRole('button', { name: '새 일정' })
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
    fireEvent.click(button)
    return within(await screen.findByRole('dialog'))
}

afterEach(() => {
    mock.restore()
    showError.mockClear()
    showSuccess.mockClear()
})

test('원본 일정마다 기간, 그룹, 반복, 다음 회차를 적고 제목은 목록의 조건을 실은 상세로 간다', async () => {
    const calls = openList({ search: 'groupId=none&isRecurring=false&sort=created&order=asc&from=2026-12-01' })

    const link = await screen.findByRole('link', { name: '휴가' })
    const href = new URL(link.getAttribute('href') ?? '', 'https://gumyo.test')
    expect(href.pathname).toBe('/manage/calendar/events/a%2Fb%40google.com')
    expect(new URLSearchParams(href.searchParams.get('list') ?? '').get('groupId')).toBe('none')

    await waitFor(() => expect(link.closest('tr')?.textContent).toBe('휴가2026.12.24 – 12.25업무매주 월2027.01.04'))
    expect(screen.getByRole('link', { name: '회의' }).closest('tr')?.textContent).toBe('회의2026.12.01 09:00 – 10:00그룹 없음지남')

    const search = calls.find(({ path }) => path.startsWith('/api/calendar/events/search'))?.path.split('?')[1]
    expect(Object.fromEntries(new URLSearchParams(search))).toEqual({
        groupId: 'none',
        isRecurring: 'false',
        from: '2026-12-01',
        sort: 'created',
        order: 'asc',
        page: '1',
    })
})

test('세션의 시간대로 구한 오늘의 종일 일정을 보이는 첫 그룹에 만든다', async () => {
    const calls = openList()
    const dialog = await openDialog()

    fireEvent.change(dialog.getByLabelText('제목'), { target: { value: '새 회의' } })
    fireEvent.click(dialog.getByRole('button', { name: '만들기' }))

    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(document.querySelector('[data-slot=event-create-dialog]')).toBeNull())
    const today = getTodayDateOnly(TIMEZONE)
    expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({
        title: '새 회의',
        groupId: 'work',
        isAllDay: true,
        startDate: today,
        endDate: addDaysToDateOnly(today, 1),
    })
    await waitFor(() => expect(calls.filter(({ path }) => path.startsWith('/api/calendar/events/search'))).toHaveLength(2))
})

test('끝이 시작보다 빠르면 보내지 않고 종료 칸 아래에 이유를 적는다', async () => {
    const calls = openList({ groups: [] })
    const dialog = await openDialog()

    fireEvent.change(dialog.getByLabelText('제목'), { target: { value: '새 회의' } })
    fireEvent.click(dialog.getByRole('checkbox', { name: '종일' }))
    fireEvent.change(await dialog.findByRole('combobox', { name: '종료 시' }), { target: { value: '08' } })
    fireEvent.click(dialog.getByRole('button', { name: '만들기' }))

    expect(await dialog.findByText('종료 시간은 시작 시간보다 늦어야 합니다.')).toBeDefined()
    expect(calls.some(({ method }) => method === 'POST')).toBe(false)
})

test('hub 가 거절하면 알리고 입력을 남긴다', async () => {
    const calls = openList({ groups: [], isRefused: true })
    const dialog = await openDialog()

    fireEvent.change(dialog.getByLabelText('제목'), { target: { value: '새 회의' } })
    fireEvent.click(dialog.getByRole('button', { name: '만들기' }))

    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
    expect(calls.find(({ method }) => method === 'POST')?.body).toMatchObject({ groupId: null })
    expect(dialog.getByLabelText('제목').getAttribute('value')).toBe('새 회의')
})
