import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'

const USER_ID = 'user-1'
const EMPTY_TEXT = '목록에서 별표를 눌러 추가하세요'
const FAILED_TEXT = '즐겨찾기를 불러오지 못했습니다'
const SIDEBAR_LABELS = { navigation: '', description: '', open: '', close: '', expand: '', collapse: '' }

const fetchFavoriteTrips = mock<() => Promise<TripSummary[]>>()

mock.module('@entities/trip/trip/trip-favorite.action', () => ({ toggleFavoriteAction: mock() }))
mock.module('@entities/trip/trip/trip-favorite.api', () => ({ fetchFavoriteTrips }))
mockNextIntl(messages)

const { FavoriteNav } = await import('@features/trip/favorite-nav/favorite-nav')

const createTrip = (id: string, title: string, countryCode?: string): TripSummary => ({
    id,
    title,
    eyebrow: null,
    destination: title,
    departureAirportCode: null,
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
    isFavorite: true,
    destinations: countryCode ? [{ countryCode, city: null }] : [],
    flights: [],
})

const TRIPS = [createTrip('trip-1', '오사카 여행 노트', 'JP'), createTrip('trip-2', '타이베이 3일')]

const renderNav = ({ trips, activePath = '/trips', isCollapsed = false }: { trips?: TripSummary[]; activePath?: string; isCollapsed?: boolean }) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (trips) queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.FAVORITES(USER_ID), trips)

    return render(
        <TooltipProvider>
            <AppSidebarContext
                value={{ isCollapsed, isMobile: false, labels: SIDEBAR_LABELS, toggle: mock(), openMobile: mock(), closeMobile: mock() }}>
                <FavoriteNav userId={USER_ID} activePath={activePath} />
            </AppSidebarContext>
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
}

beforeEach(() => fetchFavoriteTrips.mockReset())

describe('FavoriteNav', () => {
    test('즐겨찾기가 없으면 안내 문구를 보이고, 접히면 아무것도 그리지 않는다', () => {
        const { unmount } = renderNav({ trips: [] })
        expect(screen.getByText(EMPTY_TEXT)).toBeDefined()
        unmount()

        expect(renderNav({ trips: [], isCollapsed: true }).container.textContent).toBe('')
    })

    test('나라 코드와 함께 여행으로 연결한다', () => {
        renderNav({ trips: TRIPS })

        expect(screen.getByRole('region', { name: '즐겨찾기' })).toBeDefined()
        expect(screen.getByText('JP')).toBeDefined()
        expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/trips/trip-1', '/trips/trip-2'])
    })

    test.each([
        ['/trips/trip-2', [null, 'page']],
        ['/trips/trip-2/edit', [null, 'page']],
        ['/trips/trip-22', [null, null]],
    ])('%s 에서 보고 있는 여행만 표시한다', (activePath, currents) => {
        renderNav({ trips: TRIPS, activePath })

        expect(screen.getAllByRole('link').map((link) => link.getAttribute('aria-current'))).toEqual(currents)
    })

    test('접히면 제목은 접근성 이름으로만 남는다', () => {
        renderNav({ trips: TRIPS, isCollapsed: true })

        expect(screen.getByRole('link', { name: '오사카 여행 노트' })).toBeDefined()
        expect(screen.queryByText('즐겨찾기')).toBeNull()
    })

    test('불러오지 못하면 빈 목록과 다른 안내를 보이고 다시 시도할 수 있다', async () => {
        fetchFavoriteTrips.mockRejectedValueOnce(new Error('failed'))
        fetchFavoriteTrips.mockResolvedValueOnce(TRIPS)
        renderNav({})
        expect(await screen.findByText(FAILED_TEXT)).toBeDefined()
        expect(screen.queryByText(EMPTY_TEXT)).toBeNull()

        fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
        await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(TRIPS.length))
    })
})
