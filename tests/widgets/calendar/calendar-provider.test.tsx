import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { getMonthGridRange } from '@features/calendar/month-grid/month-grid'
import { QUERY_KEY } from '@shared/query/query-key'
import { createOccurrence, HIDDEN_GROUP, RECURRING_EVENT, SINGLE_EVENT, TODAY, VISIBLE_GROUP } from '@tests/support/calendar/render-with-calendar'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({ useRouter: () => ({ replace }) }))
mock.module('@shared/hooks/use-today', () => ({ useToday: () => null }))
setUpFakeToast()

const { CalendarProvider } = await import('@widgets/calendar/calendar-provider/calendar-provider')
const { useCalendar } = await import('@features/calendar/calendar-context/calendar-context')

notifyManager.setScheduler(queueMicrotask)

const LOGIN_HREF = '/login?next=%2Fcalendar'
const HIDDEN_EVENT = createOccurrence({ id: 'chores', groupId: HIDDEN_GROUP.id })
const originalHubUrl = process.env.NEXT_PUBLIC_HUB_API_URL

const isWrite = ({ method }: HubCall) => method !== 'GET'
const reject = (status: number, code: string) => createErrorResponse(status, code, '거절')

const renderCalendar = (respond: (call: HubCall) => Response | Promise<Response>, today = TODAY) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    const { startDate, endDate } = getMonthGridRange(today)
    queryClient.setQueryData(QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE(startDate, endDate), [SINGLE_EVENT, RECURRING_EVENT, HIDDEN_EVENT])
    queryClient.setQueryData(calendarGroupsQueryOptions().queryKey, [VISIBLE_GROUP, HIDDEN_GROUP])
    const QueryWrapper = createQueryWrapper(queryClient)
    const { result } = renderHook(useCalendar, {
        wrapper: ({ children }: PropsWithChildren) => (
            <QueryWrapper>
                <CalendarProvider today={today}>{children}</CalendarProvider>
            </QueryWrapper>
        ),
    })
    return { calls, calendar: result, queryClient }
}

beforeEach(() => {
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub.test'
    replace.mockClear()
})

afterEach(() => {
    mock.restore()
    if (originalHubUrl === undefined) delete process.env.NEXT_PUBLIC_HUB_API_URL
    else process.env.NEXT_PUBLIC_HUB_API_URL = originalHubUrl
})

describe('달과 선택', () => {
    test('서버가 읽은 일정을 다시 요청하지 않고 숨긴 그룹의 일정을 뺀다', () => {
        const { calls, calendar } = renderCalendar(() => createDataResponse([]))

        expect(calls).toEqual([])
        expect(calendar.current.visibleEvents).toEqual([SINGLE_EVENT, RECURRING_EVENT])
        expect(calendar.current.selectedDate).toBe(TODAY)
    })

    test('1월 31일에서 두 달을 옮기면 3월 1일이 기준이고 선택한 날짜를 비운다', async () => {
        const { calendar } = renderCalendar(() => createDataResponse([]), '2026-01-31')

        await act(async () => calendar.current.showMonth(1))
        await act(async () => calendar.current.showMonth(1))

        expect(calendar.current.month).toBe('2026-03-01')
        expect(calendar.current.selectedDate).toBeNull()
    })

    test('새 달을 읽는 동안과 읽지 못했을 때 앞 달의 격자가 남고, 다시 읽으면 바뀐다', async () => {
        const answers = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()]
        const { calls, calendar } = renderCalendar(() => answers[calls.length - 1].promise)
        const earlierRows = calendar.current.weekRows

        await act(async () => calendar.current.showMonth(1))
        expect(calendar.current).toMatchObject({ month: '2027-01-01', gridMonth: '2026-12-01', isRefreshing: true, loadError: null })
        expect(calendar.current.weekRows).toEqual(earlierRows)

        await act(async () => answers[0].resolve(reject(500, 'INTERNAL_ERROR')))
        await waitFor(() => expect(calendar.current.loadError).not.toBeNull())
        expect(calendar.current).toMatchObject({ gridMonth: '2026-12-01', isRefreshing: false })
        expect(calendar.current.weekRows).toEqual(earlierRows)

        await act(async () => calendar.current.retry())
        await act(async () => answers[1].resolve(createDataResponse([])))
        await waitFor(() => expect(calendar.current).toMatchObject({ gridMonth: '2027-01-01', loadError: null, visibleEvents: [] }))
        expect(replace).not.toHaveBeenCalled()
    })

    test('그룹을 숨기거나 달을 옮기면 고른 일정이 없는 것이 된다', async () => {
        const hiddenGroup = { ...VISIBLE_GROUP, isVisible: false }
        const { calendar } = renderCalendar(({ method, path }) => {
            if (method === 'PATCH') return createDataResponse(hiddenGroup)
            return createDataResponse(path === '/api/calendar/groups' ? [hiddenGroup, HIDDEN_GROUP] : [])
        })
        await act(async () => calendar.current.selectOccurrence(SINGLE_EVENT))
        expect(calendar.current.selectedOccurrenceId).toBe(SINGLE_EVENT.occurrenceId)

        await act(async () => calendar.current.showMonth(1))
        expect(calendar.current.selectedOccurrenceId).toBeNull()
        await act(async () => calendar.current.showDate(TODAY))
        await act(async () => calendar.current.selectOccurrence(SINGLE_EVENT))
        await waitFor(() => expect(calendar.current.selectedOccurrenceId).toBe(SINGLE_EVENT.occurrenceId))

        await act(async () => void calendar.current.changeGroup(VISIBLE_GROUP.id, { isVisible: false }))
        await waitFor(() => expect(calendar.current.selectedOccurrenceId).toBeNull())
    })
})

describe('저장', () => {
    test('반복이 아닌 일정은 바로 지우고, 거절되면 false 다', async () => {
        const { calls, calendar } = renderCalendar(() => reject(500, 'INTERNAL_ERROR'))
        let isRemoved: boolean | undefined
        await act(async () => {
            isRemoved = await calendar.current.removeEvent(SINGLE_EVENT)
        })

        expect(isRemoved).toBe(false)
        expect(calls.filter(isWrite).map(({ path }) => path)).toEqual(['/api/calendar/events/meeting'])
        expect(calendar.current.scopeRequest).toBeNull()
    })

    test('반복 일정은 범위를 고르기 전에 보내지 않고, 고른 회차의 날짜로 지운다', async () => {
        const { calls, calendar } = renderCalendar(({ method }) =>
            method === 'DELETE' ? new Response(null, { status: 204 }) : createDataResponse([]),
        )
        const settled = mock()
        await act(async () => void calendar.current.removeEvent(RECURRING_EVENT).then(settled))
        expect(calls.filter(isWrite)).toEqual([])
        expect(calendar.current.scopeRequest).toEqual({ event: RECURRING_EVENT, action: { type: 'delete' } })

        await act(async () => void (await calendar.current.answerScope('one')))

        expect(calls.filter(isWrite).map(({ path }) => path)).toEqual(['/api/calendar/events/standup?scope=one&occurrenceDate=2026-12-16'])
        expect(settled.mock.calls).toEqual([[true]])
        expect(calendar.current.scopeRequest).toBeNull()
    })

    test('범위가 거절되면 묻던 것이 남고, 닫으면 false 로 끝난다', async () => {
        const { calls, calendar } = renderCalendar(({ method }) => (method === 'GET' ? createDataResponse([]) : reject(400, 'VALIDATION_ERROR')))
        const settled = mock()
        await act(async () => void calendar.current.changeEvent(RECURRING_EVENT, { title: '새 제목' }).then(settled))
        let isAnswered: boolean | undefined
        await act(async () => {
            isAnswered = await calendar.current.answerScope('following')
        })
        expect(isAnswered).toBe(false)
        expect(calls.find(isWrite)?.body).toEqual({ title: '새 제목', scope: 'following', occurrenceDate: '2026-12-16' })
        expect(calendar.current.scopeRequest).not.toBeNull()
        expect(settled).not.toHaveBeenCalled()

        await act(async () => void (await calendar.current.answerScope(null)))

        expect(settled.mock.calls).toEqual([[false]])
        expect(calendar.current.scopeRequest).toBeNull()
        expect(calls.filter(isWrite)).toHaveLength(1)
    })

    test('반복 일정의 그룹만 바꾸면 묻지 않고 전체에 보낸다', async () => {
        const { calls, calendar } = renderCalendar(() => reject(500, 'INTERNAL_ERROR'))
        await act(async () => void (await calendar.current.changeEvent(RECURRING_EVENT, { groupId: null })))

        expect(calls.find(isWrite)?.body).toEqual({ groupId: null })
        expect(calendar.current.scopeRequest).toBeNull()
    })
})

describe('로그인이 풀렸을 때', () => {
    test('새 달의 조회와 저장이 모두 거절돼도 로그인 화면으로 한 번만 간다', async () => {
        const { calendar } = renderCalendar(() => reject(401, 'UNAUTHORIZED'))
        await act(async () => calendar.current.showMonth(1))
        await waitFor(() => expect(replace.mock.calls).toEqual([[LOGIN_HREF]]))

        await act(async () => void (await calendar.current.removeEvent(SINGLE_EVENT)))
        expect(replace).toHaveBeenCalledTimes(1)
    })

    test('저장이 거절되면 로그인 화면으로 간다', async () => {
        const { calendar } = renderCalendar(() => reject(401, 'UNAUTHORIZED'))
        await act(async () => void (await calendar.current.removeEvent(SINGLE_EVENT)))

        expect(replace.mock.calls).toEqual([[LOGIN_HREF]])
    })

    test('다른 탭에서 로그아웃한 것을 알게 되면 로그인 화면으로 한 번 간다', async () => {
        const { queryClient } = renderCalendar(() => createDataResponse([]))
        const readSession = (session: object | null) =>
            act(async () => void (await queryClient.fetchQuery({ queryKey: QUERY_KEY.AUTH.SESSION, queryFn: () => session, staleTime: 0 })))

        await readSession({ user: { id: 'user' } })
        expect(replace).not.toHaveBeenCalled()

        await readSession(null)
        await readSession(null)
        expect(replace.mock.calls).toEqual([[LOGIN_HREF]])
    })

    test('이 화면에서 로그아웃하며 세션을 비운 것에는 옮기지 않는다', async () => {
        const { queryClient } = renderCalendar(() => createDataResponse([]))
        await act(async () => void queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, null))

        expect(replace).not.toHaveBeenCalled()
    })

    test.each([
        [500, 'INTERNAL_ERROR'],
        [401, 'AI_REAUTH_REQUIRED'],
    ])('%p %p 에서는 옮기지 않는다', async (status, code) => {
        const { calendar } = renderCalendar(() => reject(status, code))
        await act(async () => void (await calendar.current.removeEvent(SINGLE_EVENT)))

        expect(replace).not.toHaveBeenCalled()
    })
})
