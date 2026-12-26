import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { TripLikeState } from '@entities/trip/trip/trip.type'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type Answer = ActionResult<unknown>

const TRIP_ID = 'trip-1'
const { TRIP, USER_STATE } = TRIP_QUERY_KEY
const FAVORITES_KEY = TRIP.FAVORITES('user-1')

const createAction = () => mock<(...input: unknown[]) => Promise<Answer>>()
const tripActions = {
    createTripAction: createAction(),
    createTripFromTemplateAction: createAction(),
    deleteDayAction: createAction(),
    deleteTripAction: createAction(),
    exportTripAction: createAction(),
    importTripAction: createAction(),
    inviteMemberAction: createAction(),
    removeInviteAction: createAction(),
    removeMemberAction: createAction(),
    reorderDaysAction: createAction(),
    saveBookingsAction: createAction(),
    saveDayAction: createAction(),
    saveFlightsAction: createAction(),
    saveInfoSectionsAction: createAction(),
    saveLodgingsAction: createAction(),
    saveScheduleKindsAction: createAction(),
    saveSidebarAction: createAction(),
    saveTripBasicsAction: createAction(),
    toggleTripLikeAction: createAction(),
    updateMemberRoleAction: createAction(),
    updateShareSettingsAction: createAction(),
}
const userStateActions = {
    resetDayChecksAction: createAction(),
    saveDayMemoAction: createAction(),
    toggleBookingCheckAction: createAction(),
    toggleScheduleCheckAction: createAction(),
}

mock.module('@entities/trip/trip/trip.action', () => tripActions)
mock.module('@entities/trip/user-state/user-state.action', () => userStateActions)
mockNextIntl(messages)

const { showSuccess, showError } = setUpFakeToast()
const { useDeleteTrip, useImportTrip, useReorderDays, useSaveFlights, useToggleTripLike } = await import('@entities/trip/trip/trip.query')
const { useResetDayChecks, useSaveDayMemo, useToggleScheduleCheck } = await import('@entities/trip/user-state/user-state.query')

notifyManager.setScheduler(queueMicrotask)

let queryClient: QueryClient

beforeEach(() => {
    Object.values({ ...tripActions, ...userStateActions }).forEach((action) => action.mockReset())
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

const renderQueryHook = <Result,>(useHook: () => Result) => renderHook(useHook, { wrapper: createQueryWrapper(queryClient) }).result
const isInvalidated = (queryKey: readonly string[]) => queryClient.getQueryState(queryKey)?.isInvalidated
const getDayIds = () => queryClient.getQueryData<{ days: { id: string }[] }>(TRIP.DETAIL(TRIP_ID))?.days.map(({ id }) => id)
const getUserState = () => queryClient.getQueryData<TripUserState>(USER_STATE.TRIP(TRIP_ID))

describe('여행의 저장', () => {
    test('저장한 id 를 돌려주고 상세, 목록, 즐겨찾기를 다시 받게 한다', async () => {
        const keys = [TRIP.DETAIL(TRIP_ID), TRIP.LIST, FAVORITES_KEY]
        keys.forEach((queryKey) => queryClient.setQueryData(queryKey, []))
        const saved = { ids: ['flight-1'], updatedAt: '2026-12-25T00:00:00.000Z' }
        tripActions.saveFlightsAction.mockResolvedValue(createSuccessBody(saved))
        const save = renderQueryHook(() => useSaveFlights(TRIP_ID))

        expect(await act(() => save.current.mutateAsync([]))).toEqual(saved)
        expect(keys.map(isInvalidated)).toEqual([true, true, true])
        expect(showSuccess).toHaveBeenCalledWith(messages.toasts.flightsSaved)
    })

    test.each([
        ['비공개로 읽은', { days: [], isPublic: false }, false],
        ['공개로 읽은', { days: [], isPublic: true }, true],
        ['아직 읽지 않은', undefined, true],
    ])('%s 여행인지를 저장할 때 함께 알린다', async (_name, detail, isPublic) => {
        const run = async (mutate: () => Promise<unknown>) => {
            queryClient.setQueryData(TRIP.DETAIL(TRIP_ID), detail)
            await act(mutate)
        }
        const { saveFlightsAction, importTripAction, reorderDaysAction, deleteTripAction } = tripActions
        const usedActions = [saveFlightsAction, importTripAction, reorderDaysAction, deleteTripAction]
        usedActions.forEach((action) => action.mockResolvedValue(createSuccessBody({ id: TRIP_ID })))
        const template = { title: '오사카', destination: '오사카', startDate: '2026-10-01', endDate: '2026-10-07' }
        const hooks = renderQueryHook(() => ({
            save: useSaveFlights(TRIP_ID),
            replace: useImportTrip(TRIP_ID),
            reorder: useReorderDays(TRIP_ID),
            remove: useDeleteTrip(),
        }))

        await run(() => hooks.current.save.mutateAsync([]))
        await run(() => hooks.current.replace.mutateAsync(template))
        await run(() => hooks.current.reorder.mutateAsync([]))
        await run(() => hooks.current.remove.mutateAsync(TRIP_ID))

        expect(usedActions.map(({ mock: { calls } }) => calls)).toEqual([
            [[TRIP_ID, [], isPublic]],
            [[TRIP_ID, template, isPublic]],
            [[TRIP_ID, [], isPublic]],
            [[TRIP_ID, isPublic]],
        ])
    })

    test('코드만 온 실패는 번역한 문구를 보이고 캐시를 그대로 둔다', async () => {
        queryClient.setQueryData(TRIP.LIST, [])
        tripActions.saveFlightsAction.mockResolvedValue(createActionFailure(new ApiError('FORBIDDEN')))
        const save = renderQueryHook(() => useSaveFlights(TRIP_ID))

        act(() => save.current.mutate([]))
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.forbidden))
        expect(isInvalidated(TRIP.LIST)).toBe(false)
    })

    test('지운 여행의 캐시만 버린다', async () => {
        const removed = [TRIP.DETAIL(TRIP_ID), TRIP.MEMBERS(TRIP_ID), TRIP.LIKE(TRIP_ID), USER_STATE.TRIP(TRIP_ID)]
        const kept = TRIP.DETAIL('trip-2')
        ;[...removed, kept].forEach((queryKey) => queryClient.setQueryData(queryKey, {}))
        tripActions.deleteTripAction.mockResolvedValue(createSuccessBody({ id: TRIP_ID }))
        const remove = renderQueryHook(() => useDeleteTrip())

        await act(() => remove.current.mutateAsync(TRIP_ID))
        expect(removed.map((queryKey) => queryClient.getQueryData(queryKey))).toEqual(removed.map(() => undefined))
        expect(queryClient.getQueryData(kept)).toBeDefined()
    })

    test('날짜 순서는 먼저 바꾸고 실패하면 되돌린다', async () => {
        const days = [
            { id: 'day-1', dayIndex: 0 },
            { id: 'day-2', dayIndex: 1 },
        ]
        queryClient.setQueryData(TRIP.DETAIL(TRIP_ID), { days })
        const answer = Promise.withResolvers<Answer>()
        tripActions.reorderDaysAction.mockReturnValue(answer.promise)
        const reorder = renderQueryHook(() => useReorderDays(TRIP_ID))

        act(() => reorder.current.mutate(['day-2', 'day-1']))
        await waitFor(() => expect(getDayIds()).toEqual(['day-2', 'day-1']))

        answer.resolve(createActionFailure(new ApiError('NOT_FOUND', 'error.tripNotFound')))
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.tripNotFound))
        expect(getDayIds()).toEqual(['day-1', 'day-2'])
    })
})

describe('useToggleTripLike', () => {
    test('빠르게 두 번 눌러도 차례로 보내고 마지막 상태가 남는다', async () => {
        const likeKey = TRIP.LIKE(TRIP_ID)
        queryClient.setQueryData<TripLikeState>(likeKey, { count: 3, liked: false })
        const answers = [Promise.withResolvers<Answer>(), Promise.withResolvers<Answer>()]
        answers.forEach(({ promise }) => tripActions.toggleTripLikeAction.mockReturnValueOnce(promise))
        const toggle = renderQueryHook(() => useToggleTripLike(TRIP_ID))

        act(() => toggle.current.mutate(true))
        await waitFor(() => expect(queryClient.getQueryData<TripLikeState>(likeKey)).toEqual({ count: 4, liked: true }))
        act(() => toggle.current.mutate(false))
        await waitFor(() => expect(queryClient.getQueryData<TripLikeState>(likeKey)).toEqual({ count: 3, liked: false }))
        expect(tripActions.toggleTripLikeAction).toHaveBeenCalledTimes(1)

        answers[0]?.resolve(createSuccessBody({ count: 4, liked: true }))
        await waitFor(() => expect(tripActions.toggleTripLikeAction).toHaveBeenCalledTimes(2))
        expect(isInvalidated(likeKey)).toBe(false)

        answers[1]?.resolve(createSuccessBody({ count: 3, liked: false }))
        await waitFor(() => expect(isInvalidated(likeKey)).toBe(true))
        expect(queryClient.getQueryData<TripLikeState>(likeKey)).toEqual({ count: 3, liked: false })
    })
})

describe('완료 표시와 메모', () => {
    beforeEach(() => {
        queryClient.setQueryData<TripUserState>(USER_STATE.TRIP(TRIP_ID), { scheduleCheckedIds: ['a', 'b'], bookingCheckedIds: [], memos: {} })
    })

    test('응답 전에 표시하고, 표시와 메모의 요청을 차례로 보낸다', async () => {
        const answer = Promise.withResolvers<Answer>()
        userStateActions.toggleScheduleCheckAction.mockReturnValue(answer.promise)
        userStateActions.saveDayMemoAction.mockResolvedValue(createSuccessBody({}))
        const toggle = renderQueryHook(() => useToggleScheduleCheck(TRIP_ID))
        const saveMemo = renderQueryHook(() => useSaveDayMemo(TRIP_ID))

        act(() => toggle.current.mutate({ itemId: 'c', checked: true }))
        act(() => saveMemo.current.mutate({ dayId: 'day-1', content: '메모' }))
        await waitFor(() =>
            expect(getUserState()).toEqual({ scheduleCheckedIds: ['a', 'b', 'c'], bookingCheckedIds: [], memos: { 'day-1': '메모' } }),
        )
        expect(userStateActions.saveDayMemoAction).not.toHaveBeenCalled()

        answer.resolve(createSuccessBody({}))
        await waitFor(() => expect(userStateActions.saveDayMemoAction).toHaveBeenCalledWith(TRIP_ID, 'day-1', '메모'))
        await waitFor(() => expect(isInvalidated(USER_STATE.TRIP(TRIP_ID))).toBe(true))
    })

    test('그날의 표시만 지우고 실패하면 되돌린다', async () => {
        const answer = Promise.withResolvers<Answer>()
        userStateActions.resetDayChecksAction.mockReturnValue(answer.promise)
        const reset = renderQueryHook(() => useResetDayChecks(TRIP_ID))

        act(() => reset.current.mutate({ dayId: 'day-1', scheduleItemIds: ['a'] }))
        await waitFor(() => expect(getUserState()?.scheduleCheckedIds).toEqual(['b']))

        answer.resolve(createActionFailure(new ApiError('NOT_FOUND', 'error.itemNotFound')))
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.itemNotFound))
        expect(getUserState()?.scheduleCheckedIds).toEqual(['a', 'b'])
        expect(showSuccess).not.toHaveBeenCalled()
    })
})
