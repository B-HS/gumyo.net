import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type ToggleResult = ActionResult<{ id: string; isFavorite: boolean }>

const USER_ID = 'user-1'
const LIST_KEY = TRIP_QUERY_KEY.TRIP.LIST
const FAVORITES_KEY = TRIP_QUERY_KEY.TRIP.FAVORITES(USER_ID)

const toggleFavoriteAction = mock<(tripId: string, isFavorite: boolean) => Promise<ToggleResult>>()

mock.module('@entities/trip/trip/trip-favorite.action', () => ({ toggleFavoriteAction }))
mockNextIntl(messages)

const { showError } = setUpFakeToast()
const { favoriteTripsQueryOptions, useToggleFavorite } = await import('@entities/trip/trip/trip-favorite.query')

notifyManager.setScheduler(queueMicrotask)

const createTrip = (id: string, isFavorite: boolean): TripSummary => ({
    id,
    title: id,
    eyebrow: null,
    destination: '교토',
    departureAirportCode: 'ICN',
    startDate: '2026-12-25',
    endDate: '2026-12-27',
    customNights: null,
    customDays: null,
    periodNote: null,
    role: 'owner',
    dayCount: 3,
    scheduleCount: 0,
    bookingCount: 0,
    updatedAt: '2026-12-25T00:00:00.000Z',
    isFavorite,
    isPublic: false,
    destinations: [{ countryCode: 'JP', city: null }],
    flights: [{ direction: 'outbound', departCode: 'ICN', arriveCode: 'KIX' }],
})

const originalFetch = globalThis.fetch
let queryClient: QueryClient

beforeEach(() => {
    toggleFavoriteAction.mockReset()
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    queryClient.setQueryData(LIST_KEY, [createTrip('kyoto', false), createTrip('osaka', true)])
    queryClient.setQueryData(FAVORITES_KEY, [createTrip('osaka', true)])
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

const renderToggle = () => renderHook(() => useToggleFavorite(USER_ID), { wrapper: createQueryWrapper(queryClient) }).result
const getStarred = () => queryClient.getQueryData<TripSummary[]>(LIST_KEY)?.flatMap(({ id, isFavorite }) => (isFavorite ? [id] : []))
const getFavorites = () => queryClient.getQueryData<TripSummary[]>(FAVORITES_KEY)?.map(({ id }) => id)

describe('favoriteTripsQueryOptions', () => {
    test('사용자마다 다른 키로 응답의 data 를 읽는다', async () => {
        const requestFavorites = mock(async () => Response.json(createSuccessBody([createTrip('osaka', true)])))
        globalThis.fetch = Object.assign(requestFavorites, { preconnect: originalFetch.preconnect })

        expect(await new QueryClient().fetchQuery(favoriteTripsQueryOptions(USER_ID))).toEqual([createTrip('osaka', true)])
        expect(requestFavorites).toHaveBeenCalledWith('/api/trips/favorites', expect.anything())
        expect(favoriteTripsQueryOptions('user-2').queryKey).not.toEqual(favoriteTripsQueryOptions(USER_ID).queryKey)
    })
})

describe('useToggleFavorite', () => {
    test('응답 전에 목록의 별과 즐겨찾기를 함께 바꾼다', async () => {
        const response = Promise.withResolvers<ToggleResult>()
        toggleFavoriteAction.mockReturnValue(response.promise)
        const toggle = renderToggle()

        act(() => toggle.current.mutate({ tripId: 'kyoto', isFavorite: true }))
        await waitFor(() => expect(getFavorites()).toEqual(['osaka', 'kyoto']))
        expect(getStarred()).toEqual(['kyoto', 'osaka'])

        response.resolve(createSuccessBody({ id: 'kyoto', isFavorite: true }))
        await waitFor(() => expect(toggle.current.isSuccess).toBe(true))
        expect(queryClient.getQueryState(LIST_KEY)?.isInvalidated).toBe(true)
        expect(queryClient.getQueryState(FAVORITES_KEY)?.isInvalidated).toBe(true)
    })

    test('실패하면 둘 다 되돌리고 서버가 보낸 문구를 보인다', async () => {
        toggleFavoriteAction.mockResolvedValue(createActionFailure(new ApiError('NOT_FOUND', 'error.tripNotFound')))
        const toggle = renderToggle()

        act(() => toggle.current.mutate({ tripId: 'osaka', isFavorite: false }))
        await waitFor(() => expect(toggle.current.isError).toBe(true))

        expect(getStarred()).toEqual(['osaka'])
        expect(getFavorites()).toEqual(['osaka'])
        expect(showError).toHaveBeenCalledWith(messages.error.tripNotFound)
    })

    test('코드만 온 실패는 코드의 문구를 보인다', async () => {
        toggleFavoriteAction.mockResolvedValue(createActionFailure(new ApiError('FORBIDDEN')))
        const toggle = renderToggle()

        act(() => toggle.current.mutate({ tripId: 'osaka', isFavorite: false }))
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.forbidden))
    })

    test('빠르게 여러 번 눌러도 차례로 보내고 마지막 상태가 남는다', async () => {
        const responses = [Promise.withResolvers<ToggleResult>(), Promise.withResolvers<ToggleResult>()]
        responses.forEach(({ promise }) => toggleFavoriteAction.mockReturnValueOnce(promise))
        const toggle = renderToggle()

        act(() => toggle.current.mutate({ tripId: 'kyoto', isFavorite: true }))
        act(() => toggle.current.mutate({ tripId: 'kyoto', isFavorite: false }))
        await waitFor(() => expect(toggleFavoriteAction).toHaveBeenCalledTimes(1))

        responses[0]?.resolve(createSuccessBody({ id: 'kyoto', isFavorite: true }))
        await waitFor(() => expect(toggleFavoriteAction).toHaveBeenCalledTimes(2))
        expect(toggleFavoriteAction.mock.calls).toEqual([
            ['kyoto', true],
            ['kyoto', false],
        ])
        expect(getFavorites()).toEqual(['osaka'])
        expect(queryClient.getQueryState(FAVORITES_KEY)?.isInvalidated).toBe(false)

        responses[1]?.resolve(createSuccessBody({ id: 'kyoto', isFavorite: false }))
        await waitFor(() => expect(queryClient.getQueryState(FAVORITES_KEY)?.isInvalidated).toBe(true))
        expect(getStarred()).toEqual(['osaka'])
        expect(getFavorites()).toEqual(['osaka'])
    })
})
