import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, onlineManager, QueryClient, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { z } from 'zod'
import type { CalendarEventChanges, CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { calendarIdSchema, type OccurrenceTarget } from '@entities/hub-calendar/hub-calendar.validate'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const {
    calendarEventListInfiniteQueryOptions,
    calendarEventQueryOptions,
    calendarEventsQueryOptions,
    calendarGroupsQueryOptions,
    getCalendarErrorMessage,
    useCalendarGroups,
    useCalendarSubscription,
    useCreateEvent,
    useCreateGroup,
    useCreateSubscription,
    useDeleteEvent,
    useDeleteGroup,
    useOrCreateCalendarSubscription,
    useRegenerateIcsToken,
    useRegenerateToken,
    useUpdateEvent,
    useUpdateGroup,
} = await import('@entities/hub-calendar/hub-calendar.query')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const { EVENTS, GROUPS, SOURCE_EVENTS, SUBSCRIPTION } = QUERY_KEY.HUB_CALENDAR
const MARCH = EVENTS.RANGE('2026-03-01', '2026-04-11')
const APRIL = EVENTS.RANGE('2026-03-29', '2026-05-09')

const createEventItem = (id: string, changes: Partial<CalendarOccurrence> = {}): CalendarOccurrence => ({
    id,
    occurrenceId: `${id}:${changes.startDate ?? '2026-03-30'}`,
    occurrenceDate: changes.startDate ?? '2026-03-30',
    title: id,
    startDate: '2026-03-30',
    endDate: '2026-03-30',
    isAllDay: true,
    groupId: null,
    ...changes,
})

const eventResponse = { uid: 'e1', title: 'e1', startDate: '2026-03-30', endDate: '2026-03-31', isAllDay: true, groupId: null }
const occurrenceResponse = { ...eventResponse, occurrenceId: 'e1:2026-03-30', occurrenceDate: '2026-03-30' }
const work: CalendarGroup = { id: 'work', name: '업무', color: 'bg-blue-500', sortOrder: 0, isVisible: true }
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

let queryClient: QueryClient

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

const readEvents = (queryKey: readonly string[]) => queryClient.getQueryData<CalendarOccurrence[]>(queryKey)

const isInvalidated = (queryKey: readonly string[]) => queryClient.getQueryState(queryKey)?.isInvalidated

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
    mock.restore()
    onlineManager.setOnline(true)
})

describe('일정 수정', () => {
    const startUpdate = async (events: CalendarOccurrence[], changes: CalendarEventChanges, target?: OccurrenceTarget) => {
        const response = Promise.withResolvers<Response>()
        stubHub(() => response.promise)
        queryClient.setQueryData(MARCH, events)
        queryClient.setQueryData(APRIL, events)
        queryClient.setQueryData(SOURCE_EVENTS.DETAIL('e1'), events[0])
        const result = render(() => useUpdateEvent())
        await act(async () => result.current.mutate({ id: 'e1', changes, target }))

        return { response, result }
    }

    test('받아 둔 모든 기간을 응답 전에 바꾸고, 성공은 알리지 않고, 일정 조회를 모두 다시 읽는다', async () => {
        const { response, result } = await startUpdate([createEventItem('e1'), createEventItem('e2')], { title: '새 제목' })

        expect([MARCH, APRIL].map((key) => readEvents(key)?.map(({ title }) => title))).toEqual([
            ['새 제목', 'e2'],
            ['새 제목', 'e2'],
        ])
        expect(isInvalidated(MARCH)).toBe(false)

        await act(async () => response.resolve(createDataResponse(eventResponse)))
        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect([MARCH, APRIL, SOURCE_EVENTS.DETAIL('e1')].map(isInvalidated)).toEqual([true, true, true])
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('실패하면 모든 기간을 되돌리고 알린다', async () => {
        const events = [createEventItem('e1')]
        const { response, result } = await startUpdate(events, { title: '새 제목' })

        await act(async () => response.resolve(createErrorResponse(404, 'CALENDAR_EVENT_NOT_FOUND', '캘린더 이벤트를 찾을 수 없습니다')))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect([readEvents(MARCH), readEvents(APRIL)]).toEqual([events, events])
        expect(showError.mock.calls).toEqual([['일정 수정 실패: 캘린더 이벤트를 찾을 수 없습니다']])
    })

    test('막대를 옮겨도 화면에서 시각이 사라지지 않는다', async () => {
        const timed = createEventItem('e1', { isAllDay: false, startTime: '09:00', endTime: '10:00' })
        await startUpdate([timed], { startDate: '2026-04-01', endDate: '2026-04-01', startTime: undefined, isAllDay: false })

        expect(readEvents(MARCH)).toEqual([{ ...timed, startDate: '2026-04-01', endDate: '2026-04-01' }])
    })

    test('고친 시각이 응답 전에 보인다', async () => {
        const timed = createEventItem('e1', { isAllDay: false, startTime: '09:00', endTime: '10:00' })
        const { startDate, endDate } = timed
        await startUpdate([timed], { startDate, endDate, startTime: '11:00', endTime: '12:30', isAllDay: false })

        expect(readEvents(MARCH)).toEqual([{ ...timed, startTime: '11:00', endTime: '12:30' }])
    })

    test('종일로 바꾸면 화면의 시각도 없앤다', async () => {
        const timed = createEventItem('e1', { isAllDay: false, startTime: '09:00', endTime: '10:00' })
        await startUpdate([timed], { startDate: '2026-03-30', endDate: '2026-03-30', isAllDay: true })

        expect(readEvents(MARCH)?.[0]).toMatchObject({ isAllDay: true, startTime: undefined, endTime: undefined })
    })

    test('반복 일정의 날짜는 미리 덮지 않고, 제목은 모든 회차를 바꾼다', async () => {
        const occurrences = ['2026-03-30', '2026-03-31'].map((date) =>
            createEventItem('e1', { startDate: date, endDate: date, rrule: { freq: 'DAILY' } }),
        )
        await startUpdate(occurrences, { title: '스탠드업', startDate: '2026-04-05', endDate: '2026-04-05', isAllDay: true })

        expect(readEvents(MARCH)?.map(({ title, startDate }) => [title, startDate])).toEqual([
            ['스탠드업', '2026-03-30'],
            ['스탠드업', '2026-03-31'],
        ])
    })

    describe('반복 범위', () => {
        const dates = ['2026-03-30', '2026-04-06', '2026-04-13']
        const weekly = dates.map((date) => createEventItem('e1', { startDate: date, endDate: date, rrule: { freq: 'WEEKLY' } }))
        const moved = { title: '옮긴 회의', startDate: '2026-04-07', endDate: '2026-04-08', isAllDay: true }
        const readPeriods = () => readEvents(MARCH)?.map(({ title, startDate, endDate }) => [title, startDate, endDate])
        const kept = dates.map((date) => ['e1', date, date])

        test.each([
            ['one', [kept[0], ['옮긴 회의', '2026-04-07', '2026-04-08'], kept[2]]],
            ['following', [kept[0], ['옮긴 회의', '2026-04-07', '2026-04-08'], ['옮긴 회의', '2026-04-14', '2026-04-15']]],
            [
                'all',
                [
                    ['옮긴 회의', '2026-03-31', '2026-04-01'],
                    ['옮긴 회의', '2026-04-07', '2026-04-08'],
                    ['옮긴 회의', '2026-04-14', '2026-04-15'],
                ],
            ],
        ] as const)('%s 에 든 회차만 같은 날수만큼 옮기고, 실패하면 되돌린다', async (scope, expected) => {
            const { response, result } = await startUpdate(weekly, moved, { scope, occurrenceDate: '2026-04-06' })

            expect(readPeriods()).toEqual(expected.map((period) => [...(period ?? [])]))
            expect(readEvents(MARCH)?.map(({ occurrenceId }) => occurrenceId)).toEqual(weekly.map(({ occurrenceId }) => occurrenceId))

            await act(async () => response.resolve(createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류')))
            await waitFor(() => expect(result.current.isError).toBe(true))
            expect(readEvents(MARCH)).toEqual(weekly)
        })

        test.each([
            ['one', ['2026-03-30', '2026-04-13']],
            ['following', ['2026-03-30']],
            ['all', []],
        ] as const)('%s 에 든 회차만 지우고, 실패하면 되돌린다', async (scope, remaining) => {
            const response = Promise.withResolvers<Response>()
            stubHub(() => response.promise)
            queryClient.setQueryData(MARCH, weekly)
            const result = render(() => useDeleteEvent())

            await act(async () => result.current.mutate({ id: 'e1', target: { scope, occurrenceDate: '2026-04-06' } }))
            expect(readEvents(MARCH)?.map(({ startDate }) => startDate)).toEqual([...remaining])

            await act(async () => response.resolve(createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류')))
            await waitFor(() => expect(result.current.isError).toBe(true))
            expect(readEvents(MARCH)).toEqual(weekly)
        })
    })

    test('오프라인이면 기다리지 않고 되돌리고 알린다', async () => {
        const events = [createEventItem('e1')]
        stubHub(() => Promise.reject(new TypeError('Failed to fetch')))
        queryClient.setQueryData(MARCH, events)
        const result = render(() => useUpdateEvent())

        onlineManager.setOnline(false)
        await act(async () => result.current.mutate({ id: 'e1', changes: { title: '새 제목' } }))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(readEvents(MARCH)).toEqual(events)
        expect(showError.mock.calls).toEqual([['일정 수정 실패: 서버에 연결하지 못했습니다. 네트워크를 확인하세요.']])
    })

    test('먼저 끝난 수정이 아직 저장되지 않은 수정을 지우지 않는다', async () => {
        const responses = new Map(['e1', 'e2'].map((id) => [id, Promise.withResolvers<Response>()]))
        const respondToUpdate = ({ path }: HubCall) => responses.get(path.split('/').at(-1) ?? '')?.promise
        const calls = stubHub(async (call) =>
            call.method === 'GET' ? createDataResponse([]) : ((await respondToUpdate(call)) ?? createDataResponse(eventResponse)),
        )
        const countReads = () => calls.filter(({ method }) => method === 'GET').length
        queryClient.setQueryData(MARCH, [createEventItem('e1'), createEventItem('e2')])
        const result = render(() => ({
            events: useQuery(calendarEventsQueryOptions({ startDate: '2026-03-01', endDate: '2026-04-11' })),
            update: useUpdateEvent(),
        }))
        await waitFor(() => expect(result.current.events.isFetching).toBe(false))
        const initialReads = countReads()
        queryClient.setQueryData(MARCH, [createEventItem('e1'), createEventItem('e2')])

        await act(async () => result.current.update.mutate({ id: 'e1', changes: { title: '첫째' } }))
        await act(async () => result.current.update.mutate({ id: 'e2', changes: { title: '둘째' } }))
        await act(async () => responses.get('e1')?.resolve(createDataResponse(eventResponse)))
        expect(countReads()).toBe(initialReads)
        expect(result.current.events.data?.map(({ title }) => title)).toEqual(['첫째', '둘째'])

        await act(async () => responses.get('e2')?.resolve(createDataResponse(eventResponse)))
        await waitFor(() => expect(countReads()).toBe(initialReads + 1))
    })
})

describe('같은 순간에 끝난 두 변경', () => {
    const range = { startDate: '2026-03-01', endDate: '2026-04-11' }

    test.each([
        ['성공', () => createDataResponse(eventResponse)],
        ['실패', () => createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류')],
    ])('일정: 둘 다 %s하면 한 번 다시 읽는다', async (_name, respond) => {
        const settled = Promise.withResolvers<void>()
        const calls = stubHub(async ({ method }) => {
            if (method === 'GET') return createDataResponse([occurrenceResponse])
            await settled.promise
            return respond()
        })
        const countReads = () => calls.filter(({ method }) => method === 'GET').length
        const result = render(() => ({ events: useQuery(calendarEventsQueryOptions(range)), first: useUpdateEvent(), second: useUpdateEvent() }))
        await waitFor(() => expect(result.current.events.isSuccess).toBe(true))

        await act(async () => {
            result.current.first.mutate({ id: 'e1', changes: { title: '첫째' } })
            result.current.second.mutate({ id: 'e1', changes: { location: '회의실' } })
        })
        expect(result.current.events.data).toMatchObject([{ title: '첫째', location: '회의실' }])
        expect(countReads()).toBe(1)

        await act(async () => settled.resolve())
        await waitFor(() => expect(countReads()).toBe(2))
        await waitFor(() => expect(result.current.events.data).toMatchObject([{ title: 'e1' }]))
        expect([result.current.first, result.current.second].map(({ isPending }) => isPending)).toEqual([false, false])
        expect(countReads()).toBe(2)
    })

    test.each([
        ['성공', () => createDataResponse(work)],
        ['실패', () => createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류')],
    ])('그룹: 둘 다 %s하면 한 번 다시 읽는다', async (_name, respond) => {
        const settled = Promise.withResolvers<void>()
        const calls = stubHub(async ({ method }) => {
            if (method === 'GET') return createDataResponse([work])
            await settled.promise
            return respond()
        })
        const countReads = () => calls.filter(({ method }) => method === 'GET').length
        const result = render(() => ({ groups: useCalendarGroups(), first: useUpdateGroup(), second: useUpdateGroup() }))
        await waitFor(() => expect(result.current.groups.isSuccess).toBe(true))

        await act(async () => {
            result.current.first.mutate({ id: 'work', changes: { isVisible: false } })
            result.current.second.mutate({ id: 'work', changes: { name: '개인' } })
        })
        expect(result.current.groups.data).toEqual([{ ...work, name: '개인', isVisible: false }])

        await act(async () => settled.resolve())
        await waitFor(() => expect(countReads()).toBe(2))
        await waitFor(() => expect(result.current.groups.data).toEqual([work]))
        expect(countReads()).toBe(2)
    })
})

describe('그룹 만들기와 겹친 그룹 수정', () => {
    test('만들기가 먼저 실패해도 아직 저장되지 않은 수정이 화면에 남는다', async () => {
        const responses = { POST: Promise.withResolvers<Response>(), PATCH: Promise.withResolvers<Response>() }
        const calls = stubHub(({ method }) => {
            if (method === 'POST') return responses.POST.promise
            return method === 'PATCH' ? responses.PATCH.promise : createDataResponse([work])
        })
        const countReads = () => calls.filter(({ method }) => method === 'GET').length
        const result = render(() => ({ groups: useCalendarGroups(), create: useCreateGroup(), update: useUpdateGroup() }))
        await waitFor(() => expect(result.current.groups.isSuccess).toBe(true))

        await act(async () => result.current.create.mutate({ name: '개인', color: 'bg-red-500' }))
        await act(async () => result.current.update.mutate({ id: 'work', changes: { isVisible: false } }))
        await act(async () => responses.POST.resolve(createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류')))
        await waitFor(() => expect(result.current.create.isError).toBe(true))
        expect(result.current.groups.data).toEqual([{ ...work, isVisible: false }])
        expect(countReads()).toBe(1)

        await act(async () => responses.PATCH.resolve(createDataResponse(work)))
        await waitFor(() => expect(countReads()).toBe(2))
    })
})

describe('일정 만들기와 삭제', () => {
    test('만들면 알리고 다시 읽는다', async () => {
        stubHub(() => createDataResponse(eventResponse))
        queryClient.setQueryData(MARCH, [])
        const result = render(() => useCreateEvent())

        await act(() => result.current.mutateAsync({ title: '회의', startDate: '2026-03-30', endDate: '2026-03-30', isAllDay: true, groupId: null }))
        expect(showSuccess.mock.calls).toEqual([['일정이 생성되었습니다.']])
        expect(isInvalidated(MARCH)).toBe(true)
    })

    test('삭제하면 모든 회차를 응답 전에 없애고, 거절되면 되돌리고 실패로 알린다', async () => {
        const response = Promise.withResolvers<Response>()
        stubHub(() => response.promise)
        const events = [createEventItem('e1'), createEventItem('e1', { startDate: '2026-03-31', endDate: '2026-03-31' }), createEventItem('e2')]
        queryClient.setQueryData(MARCH, events)
        const result = render(() => useDeleteEvent())

        await act(async () => result.current.mutate({ id: 'e1' }))
        expect(readEvents(MARCH)?.map(({ id }) => id)).toEqual(['e2'])

        await act(async () => response.resolve(createErrorResponse(500, 'INTERNAL_ERROR', '서버 내부 오류가 발생했습니다')))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(readEvents(MARCH)).toEqual(events)
        expect(showSuccess).not.toHaveBeenCalled()
        expect(showError.mock.calls).toEqual([['일정 삭제 실패: 서버 내부 오류가 발생했습니다']])
    })
})

test('일정이나 그룹을 지우면 성공을 알리고 일정과 그룹을 모두 다시 읽는다', async () => {
    stubHub(() => new Response(null, { status: 204 }))
    const reset = () => [MARCH, GROUPS].forEach((queryKey) => queryClient.setQueryData<unknown>(queryKey, []))
    reset()
    const result = render(() => ({ event: useDeleteEvent(), group: useDeleteGroup() }))

    await act(() => result.current.event.mutateAsync({ id: 'e1' }))
    expect([MARCH, GROUPS].map(isInvalidated)).toEqual([true, true])

    reset()
    await act(() => result.current.group.mutateAsync({ id: 'work', moveTo: 'none' }))
    expect([MARCH, GROUPS].map(isInvalidated)).toEqual([true, true])
    expect(showSuccess.mock.calls).toEqual([['일정이 삭제되었습니다.'], ['그룹이 삭제되었습니다.']])
})

test('일정을 저장해도 아직 저장되지 않은 그룹 수정을 옛 값으로 덮지 않는다', async () => {
    const groupResponse = Promise.withResolvers<Response>()
    const calls = stubHub(({ method, path }) => {
        if (method === 'GET') return createDataResponse([work])
        return path.includes('/groups/') ? groupResponse.promise : createDataResponse(eventResponse)
    })
    const countReads = () => calls.filter(({ method }) => method === 'GET').length
    const result = render(() => ({ groups: useCalendarGroups(), group: useUpdateGroup(), event: useUpdateEvent() }))
    await waitFor(() => expect(result.current.groups.isSuccess).toBe(true))

    await act(async () => result.current.group.mutate({ id: 'work', changes: { isVisible: false } }))
    await act(() => result.current.event.mutateAsync({ id: 'e1', changes: { title: '새 제목' } }))
    expect(result.current.groups.data).toEqual([{ ...work, isVisible: false }])
    expect(countReads()).toBe(1)

    await act(async () => groupResponse.resolve(createDataResponse(work)))
    await waitFor(() => expect(countReads()).toBe(2))
})

describe('그룹', () => {
    test('응답을 기다리지 않고 그 그룹만 숨기고, 실패하면 되돌린다', async () => {
        const response = Promise.withResolvers<Response>()
        const groups = [work, { ...work, id: 'home', name: '집' }]
        stubHub(() => response.promise)
        queryClient.setQueryData(GROUPS, groups)
        const result = render(() => useUpdateGroup())

        await act(async () => result.current.mutate({ id: 'work', changes: { isVisible: false } }))
        expect(queryClient.getQueryData<CalendarGroup[]>(GROUPS)).toEqual([{ ...work, isVisible: false }, ...groups.slice(1)])

        await act(async () => response.reject(new TypeError('Failed to fetch')))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(queryClient.getQueryData<CalendarGroup[]>(GROUPS)).toEqual(groups)
        expect(showError.mock.calls).toEqual([['그룹 수정 실패: 서버에 연결하지 못했습니다. 네트워크를 확인하세요.']])
    })

    test('오프라인이면 기다리지 않고 되돌리고 알린다', async () => {
        stubHub(() => Promise.reject(new TypeError('Failed to fetch')))
        queryClient.setQueryData(GROUPS, [work])
        const result = render(() => useUpdateGroup())

        onlineManager.setOnline(false)
        await act(async () => result.current.mutate({ id: 'work', changes: { isVisible: false } }))
        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(queryClient.getQueryData<CalendarGroup[]>(GROUPS)).toEqual([work])
        expect(showError.mock.calls).toEqual([['그룹 수정 실패: 서버에 연결하지 못했습니다. 네트워크를 확인하세요.']])
    })

    test('만들면 성공을, 일정이 든 그룹을 지우면 실패를 알리고 두 경우 모두 다시 읽는다', async () => {
        stubHub(({ method }) =>
            method === 'POST'
                ? createDataResponse(work)
                : createErrorResponse(409, 'CALENDAR_GROUP_HAS_EVENTS', '이벤트가 있는 그룹은 삭제할 수 없습니다'),
        )
        const result = render(() => ({ create: useCreateGroup(), remove: useDeleteGroup() }))

        queryClient.setQueryData(GROUPS, [work])
        await act(() => result.current.create.mutateAsync({ name: '업무', color: 'bg-blue-500' }))
        expect(showSuccess.mock.calls).toEqual([['그룹이 생성되었습니다.']])
        expect(isInvalidated(GROUPS)).toBe(true)

        queryClient.setQueryData(GROUPS, [work])
        await act(async () => result.current.remove.mutate({ id: 'work' }))
        await waitFor(() => expect(result.current.remove.isError).toBe(true))
        expect(showSuccess).toHaveBeenCalledTimes(1)
        expect(showError.mock.calls).toEqual([['그룹 삭제 실패: 일정이 있는 그룹입니다. 옮길 그룹을 고르세요.']])
        expect(isInvalidated(GROUPS)).toBe(true)
    })
})

describe('구독', () => {
    test('calendar 는 없으면 만들고, gumyo 는 없다는 것을 보인다', async () => {
        const calls = stubHub(({ method }) =>
            method === 'GET' ? createErrorResponse(404, 'CALENDAR_SUBSCRIPTION_NOT_FOUND', '없다') : createDataResponse(subscription),
        )

        const existing = render(() => useCalendarSubscription())
        await waitFor(() => expect(existing.current.isSuccess).toBe(true))
        expect(existing.current.data).toBeNull()
        expect(calls.map(({ method }) => method)).toEqual(['GET'])

        queryClient.clear()
        const created = render(() => useOrCreateCalendarSubscription())
        await waitFor(() => expect(created.current.data).toEqual(subscription))
        expect(calls.map(({ method }) => method)).toEqual(['GET', 'GET', 'POST'])
    })

    test('다른 실패에는 구독을 만들지 않는다', async () => {
        const calls = stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류'))
        const result = render(() => useOrCreateCalendarSubscription())

        await waitFor(() => expect(result.current.isError).toBe(true))
        expect(calls.map(({ method }) => method)).toEqual(['GET'])
    })

    test('만들거나 토큰을 다시 발급하면 알리고 구독을 다시 읽는다', async () => {
        stubHub(({ path }) => createDataResponse(path.endsWith('/subscription') ? subscription : { token: 'n', icsToken: 'n' }))
        const result = render(() => ({ create: useCreateSubscription(), token: useRegenerateToken(), icsToken: useRegenerateIcsToken() }))
        const run = async (mutate: () => Promise<unknown>) => {
            queryClient.setQueryData(SUBSCRIPTION, subscription)
            await act(mutate)
            expect(isInvalidated(SUBSCRIPTION)).toBe(true)
        }

        await run(() => result.current.create.mutateAsync('내 캘린더'))
        await run(() => result.current.token.mutateAsync())
        await run(() => result.current.icsToken.mutateAsync())
        expect(showSuccess.mock.calls).toEqual([['구독이 생성되었습니다.'], ['CalDAV 토큰이 재생성되었습니다.'], ['ICS 토큰이 재생성되었습니다.']])
    })
})

describe('조회', () => {
    test('그룹과 일정 하나를 읽는다', async () => {
        stubHub(({ path }) => createDataResponse(path.endsWith('/groups') ? [work] : eventResponse))
        const result = render(() => ({ groups: useCalendarGroups(), event: useQuery(calendarEventQueryOptions('e1')) }))

        await waitFor(() => expect(result.current.event.isSuccess && result.current.groups.isSuccess).toBe(true))
        expect(result.current.groups.data).toEqual([work])
        expect(result.current.event.data?.endDate).toBe('2026-03-30')
    })

    test('검색 결과를 마지막 쪽까지 이어 읽는다', async () => {
        const calls = stubHub(({ path }) => {
            const page = Number(new URLSearchParams(path.split('?')[1]).get('page'))
            const data = [{ ...eventResponse, uid: `e${page}`, nextOccurrence: null }]
            return Response.json({ success: true, data, pagination: { page, limit: 1, total: 2, totalPages: 2 } })
        })
        const result = render(() => useInfiniteQuery(calendarEventListInfiniteQueryOptions({ q: 'e', limit: 1 })))

        await waitFor(() => expect(result.current.hasNextPage).toBe(true))
        await act(() => result.current.fetchNextPage())
        await waitFor(() => expect(result.current.hasNextPage).toBe(false))
        expect(result.current.data?.pages.flatMap(({ data }) => data.map(({ id }) => id))).toEqual(['e1', 'e2'])
        expect(calls).toHaveLength(2)
    })

    test('서버가 채운 기간과 그룹을 브라우저의 hook 이 그대로 쓴다', async () => {
        const range = { startDate: '2026-03-01', endDate: '2026-04-11' }
        const calls = stubHub(() => createDataResponse([]))
        queryClient.setDefaultOptions({ queries: { staleTime: Infinity } })
        await queryClient.prefetchQuery(
            calendarEventsQueryOptions(range, async (_path, schema) => schema.parse({ success: true, data: [occurrenceResponse] })),
        )
        await queryClient.prefetchQuery(calendarGroupsQueryOptions(async (_path, schema) => schema.parse({ success: true, data: [work] })))
        const result = render(() => ({ events: useQuery(calendarEventsQueryOptions(range)), groups: useCalendarGroups() }))

        expect(result.current.events.data?.map(({ id }) => id)).toEqual(['e1'])
        expect(result.current.groups.data).toEqual([work])
        expect(calls).toEqual([])
    })
})

describe('getCalendarErrorMessage', () => {
    const createFieldError = (path: string) =>
        new ApiError('VALIDATION_ERROR', '요청 데이터가 유효하지 않습니다', { details: { fields: [{ path, reason: 'invalid_value' }] } })

    test.each([
        [new ApiError('UNAUTHORIZED', '인증이 필요합니다'), '로그인이 끊겼습니다. 다시 로그인하세요.'],
        [new ApiError('AI_REAUTH_REQUIRED', '재인증이 필요합니다', { status: 401 }), '재인증이 필요합니다'],
        [new ApiError('NETWORK'), '서버에 연결하지 못했습니다. 네트워크를 확인하세요.'],
        [new ApiError('INVALID_RESPONSE'), '잠시 후 다시 시도하세요.'],
        [new ApiError('CONFLICT'), '잠시 후 다시 시도하세요.'],
        [new Error('Cannot read properties of undefined'), '잠시 후 다시 시도하세요.'],
        [new z.ZodError([]), '잠시 후 다시 시도하세요.'],
        [calendarIdSchema.safeParse('').error, '입력값을 확인하세요.'],
        [new ApiError('CALENDAR_GROUP_HAS_EVENTS', '이벤트가 있다'), '일정이 있는 그룹입니다. 옮길 그룹을 고르세요.'],
        [createFieldError('title'), '요청 데이터가 유효하지 않습니다'],
        [createFieldError('scope'), '이 반복 규칙은 한 번에 다른 날로 옮길 수 없습니다. 이 일정만 옮기세요.'],
        [createFieldError('occurrenceDate'), '이미 바뀐 일정입니다. 다시 불러온 뒤 시도하세요.'],
        [createFieldError('endDate'), '종료일은 시작일과 같거나 이후여야 합니다.'],
    ])('오류 코드를 보이지 않는다: %p', (error, message) => {
        expect(getCalendarErrorMessage(error)).toBe(message)
    })
})
