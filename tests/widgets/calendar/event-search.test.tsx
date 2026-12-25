import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import { calendarEventsQueryOptions, calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import type { CalendarContextValue } from '@features/calendar/calendar-context/calendar-context'
import { getMonthGridRange } from '@features/calendar/month-grid/month-grid'
import { HIDDEN_GROUP, TODAY, VISIBLE_GROUP } from '@tests/support/calendar/render-with-calendar'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ useRouter: () => ({ replace: mock() }) }))
mock.module('@shared/hooks/use-today', () => ({ useToday: () => null }))
const { showError } = setUpFakeToast()

const { CalendarProvider } = await import('@widgets/calendar/calendar-provider/calendar-provider')
const { EventSearch } = await import('@widgets/calendar/event-search/event-search')
const { useCalendar } = await import('@features/calendar/calendar-context/calendar-context')

const SEARCH_PATH = '/api/calendar/events/search'
const RANGE_PATH = '/api/calendar/events/range'
const originalHubUrl = process.env.NEXT_PUBLIC_HUB_API_URL

const SINGLE = {
    uid: 'meeting',
    title: '회의',
    startDate: '2026-12-28',
    endDate: '2026-12-28',
    startTime: '10:00',
    endTime: '11:00',
    isAllDay: false,
    groupId: VISIBLE_GROUP.id,
    nextOccurrence: '2026-12-28',
}
const WEEKLY = {
    ...SINGLE,
    uid: 'standup',
    title: '주간 회의',
    startDate: '2026-01-07',
    endDate: '2026-01-07',
    rrule: { freq: 'WEEKLY', interval: 1 },
}
const COMING = { ...WEEKLY, nextOccurrence: '2026-12-30' }
const ENDED = { ...WEEKLY, nextOccurrence: null }

const createPage = (data: readonly unknown[], page = 1, totalPages = 1) =>
    Response.json({ success: true, data, pagination: { page, limit: 20, total: data.length * totalPages, totalPages } })

const renderSearch = async (respond: (call: HubCall) => Response | Promise<Response>) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(calendarEventsQueryOptions(getMonthGridRange(TODAY)).queryKey, [])
    queryClient.setQueryData(calendarGroupsQueryOptions().queryKey, [VISIBLE_GROUP, HIDDEN_GROUP])

    const current: { calendar?: CalendarContextValue } = {}
    const Screen: FC = () => {
        const calendar = useCalendar()
        current.calendar = calendar
        return (
            <>
                <div ref={calendar.gridRef} role='grid' tabIndex={0} />
                <EventSearch />
            </>
        )
    }
    render(
        <CalendarProvider today={TODAY}>
            <Screen />
        </CalendarProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    const getCalendar = () => {
        if (!current.calendar) throw new Error('달력이 없다')
        return current.calendar
    }
    await act(async () => getCalendar().openOverlay({ kind: 'search' }))
    return { calls, getCalendar }
}

const type = (value: string) => fireEvent.change(screen.getByRole('searchbox'), { target: { value } })
const find = async (title: string) => {
    type('회의')
    return screen.findByRole('button', { name: title })
}

beforeEach(() => {
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub.test'
})

afterEach(() => {
    mock.restore()
    if (originalHubUrl === undefined) delete process.env.NEXT_PUBLIC_HUB_API_URL
    else process.env.NEXT_PUBLIC_HUB_API_URL = originalHubUrl
})

describe('찾기', () => {
    test('입력칸에 초점이 가고 100자까지만 받으며 빈 검색어는 요청하지 않는다', async () => {
        const { calls } = await renderSearch(() => createPage([]))
        const input = screen.getByRole('searchbox')
        expect(document.activeElement).toBe(input)
        expect(input.getAttribute('maxlength')).toBe('100')

        type('   ')
        await act(async () => Bun.sleep(400))
        expect(calls).toEqual([])
    })

    test('마지막 검색어로 한 번만 찾는다', async () => {
        const { calls } = await renderSearch(() => createPage([]))
        type('회')
        type('회의 ')
        await screen.findByText('찾는 일정이 없습니다.')

        expect(calls.map(({ path }) => Object.fromEntries(new URL(path, 'https://hub.test').searchParams))).toEqual([
            { q: '회의', limit: '20', sort: 'start', order: 'desc', page: '1' },
        ])
    })

    test('다음 결과를 읽지 못해도 앞 결과가 남고, 다시 시도하면 이어진다', async () => {
        let hasFailed = false
        await renderSearch(({ path }) => {
            if (!path.includes('page=2')) return createPage([SINGLE], 1, 2)
            if (hasFailed) return createPage([COMING], 2, 2)
            hasFailed = true
            return createErrorResponse(500, 'INTERNAL_ERROR', '거절')
        })
        await find(SINGLE.title)
        fireEvent.click(screen.getByRole('button', { name: '더 보기' }))

        await screen.findByText('다음 결과를 불러오지 못했습니다')
        expect(screen.getByRole('button', { name: SINGLE.title })).toBeDefined()

        fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
        await screen.findByRole('button', { name: COMING.title })
        expect(screen.getByText('마지막 결과입니다')).toBeDefined()
    })

    test('처음부터 읽지 못하면 오류를 보이고 다시 시도한다', async () => {
        let hasFailed = false
        await renderSearch(() => {
            if (hasFailed) return createPage([SINGLE])
            hasFailed = true
            return createErrorResponse(500, 'INTERNAL_ERROR', '거절')
        })
        type('회의')
        fireEvent.click(await screen.findByRole('button', { name: '다시 시도' }))

        expect(await screen.findByRole('button', { name: SINGLE.title })).toBeDefined()
    })
})

describe('고르기', () => {
    test('그 날로 옮기고 창을 닫은 뒤 상세를 연다', async () => {
        const { getCalendar } = await renderSearch(({ path }) => (path.startsWith(SEARCH_PATH) ? createPage([SINGLE]) : createDataResponse([])))
        fireEvent.click(await find(SINGLE.title))
        await waitFor(() => expect(getCalendar().overlay?.kind).toBe('detail'))

        expect(getCalendar()).toMatchObject({
            selectedDate: SINGLE.startDate,
            overlay: { shouldTakeFocus: true, event: { id: SINGLE.uid, occurrenceDate: SINGLE.startDate } },
        })
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    test('반복 일정은 첫 회차가 아니라 다음 회차를 고친다', async () => {
        const { calls, getCalendar } = await renderSearch(({ path, method }) => {
            if (method === 'PATCH') return createErrorResponse(500, 'INTERNAL_ERROR', '거절')
            return path.startsWith(SEARCH_PATH) ? createPage([COMING]) : createDataResponse([])
        })
        fireEvent.click(await find(COMING.title))
        await waitFor(() => expect(getCalendar().overlay?.kind).toBe('detail'))

        const { overlay } = getCalendar()
        if (overlay?.kind !== 'detail') throw new Error('상세가 열리지 않았다')
        expect(overlay.event).toMatchObject({ startDate: '2026-12-30', endDate: '2026-12-30', occurrenceId: 'standup:2026-12-30' })

        await act(async () => void getCalendar().changeEvent(overlay.event, { title: '새 제목' }))
        await act(async () => void (await getCalendar().answerScope('one')))
        expect(calls.find(({ method }) => method === 'PATCH')?.body).toEqual({ title: '새 제목', scope: 'one', occurrenceDate: '2026-12-30' })
    })

    test('끝난 반복 일정은 지워지지 않은 첫 회차를 읽어서 연다', async () => {
        const { calls, getCalendar } = await renderSearch(({ path }) => {
            if (path.startsWith(SEARCH_PATH)) return createPage([ENDED])
            const createDay = (date: string) => ({ ...WEEKLY, startDate: date, endDate: date, occurrenceId: `standup:${date}`, occurrenceDate: date })
            return createDataResponse([createDay('2026-01-21'), createDay('2026-01-14')])
        })
        fireEvent.click(await find(ENDED.title))
        await waitFor(() => expect(getCalendar().overlay).toMatchObject({ kind: 'detail', event: { occurrenceDate: '2026-01-14' } }))

        expect(calls.find(({ path }) => path.startsWith(RANGE_PATH))?.path).toContain('startDate=2026-01-07&endDate=2027-01-07')
    })

    test.each([
        ['회차가 없으면', () => createDataResponse([])],
        ['회차를 읽지 못하면', () => createErrorResponse(500, 'INTERNAL_ERROR', '거절')],
    ])('끝난 반복 일정의 %s 알리고 열지 않는다', async (_name, respond) => {
        const { getCalendar } = await renderSearch(({ path }) => (path.startsWith(SEARCH_PATH) ? createPage([ENDED]) : respond()))
        fireEvent.click(await find(ENDED.title))
        await waitFor(() => expect(showError.mock.calls).toEqual([['지난 일정의 날짜를 찾지 못했습니다.']]))

        expect(getCalendar()).toMatchObject({ overlay: { kind: 'search' }, selectedDate: TODAY })
    })
})
