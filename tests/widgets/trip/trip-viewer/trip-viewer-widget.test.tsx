import { afterAll, beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { TripDayDetail, TripDetail } from '@entities/trip/trip/trip.type'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'

const navigation = await import('next/navigation')
const searchParams = await import('@shared/lib/search-params')
const fetchTripDetail = mock()
const updateSearchParams = mock()
const saveSharing = mock()
const toggleSchedule = mock()
const resetDay = mock()
let search = ''
let userState: TripUserState

mock.module('next/navigation', () => ({ ...navigation, useSearchParams: () => new URLSearchParams(search) }))
mock.module('@shared/i18n/navigation', () => ({ Link: 'a' }))
mock.module('@shared/lib/search-params', () => ({ ...searchParams, updateSearchParams }))
mock.module('@entities/trip/trip/trip.query', () => ({
    useTripDetail: (tripId: string) =>
        useQuery({ queryKey: TRIP_QUERY_KEY.TRIP.DETAIL(tripId), queryFn: fetchTripDetail, enabled: tripId.length > 0 }),
    useUpdateShareSettings: () => ({ isPending: false, mutate: saveSharing }),
}))
mock.module('@entities/trip/user-state/user-state.query', () => ({
    useTripUserState: () => ({ data: userState, isError: false }),
    useToggleScheduleCheck: () => ({ mutate: toggleSchedule }),
    useToggleBookingCheck: () => ({ mutate: mock() }),
    useResetDayChecks: () => ({ mutate: resetDay }),
    useSaveDayMemo: () => ({ mutateAsync: mock() }),
}))
mockNextIntl(ko)

const { TripViewerWidget } = await import('@widgets/trip/trip-viewer/trip-viewer-widget')

const TRIP_ID = 'trip-1'
const PRINT_HREF = '/trips/trip-1/print'

const createDay = (dayIndex: number, title: string, date: string): TripDayDetail => ({
    id: `day-${dayIndex}`,
    tripId: TRIP_ID,
    dayIndex,
    date,
    shortLabel: title,
    title: `${title} 하루`,
    subtitle: null,
    overview: null,
    planHeadline: null,
    planNote: null,
    closingHeadline: null,
    closingNote: null,
    morningSummary: null,
    afternoonSummary: null,
    eveningSummary: null,
    facts: [],
    routes: [],
    notes: [],
    scheduleItems: [`${title} 점심`, `${title} 저녁`].map((itemTitle, sortOrder) => ({
        id: `item-${dayIndex}-${sortOrder}`,
        dayId: `day-${dayIndex}`,
        sortOrder,
        timeLabel: '12:00',
        kindId: 'kind-1',
        title: itemTitle,
        note: null,
        bufferNote: null,
        mapQuery: null,
    })),
})

const TRIP: TripDetail = {
    id: TRIP_ID,
    ownerId: 'user-1',
    title: '오사카',
    eyebrow: null,
    destination: '오사카',
    departureAirportCode: null,
    startDate: '2000-10-01',
    endDate: '2000-10-02',
    customNights: null,
    customDays: null,
    periodNote: null,
    sidebarNote: null,
    disclaimer: null,
    verifiedOn: null,
    bufferPolicy: null,
    bookingNote: null,
    footerNote: null,
    isPublic: false,
    shareSlug: 'osaka',
    likeCount: 0,
    revision: 0,
    createdAt: '2000-01-01T00:00:00.000Z',
    updatedAt: '2000-01-01T00:00:00.000Z',
    viewerRole: 'owner',
    owner: { id: 'user-1', name: '여행자', username: 'traveler', image: null },
    destinations: [],
    flights: [],
    lodgings: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [createDay(0, '난바', '2000-10-01'), createDay(1, '고베', '2000-10-02')],
    bookings: [],
    infoSections: [],
}

const renderViewer = (detail?: object, props?: Partial<ComponentProps<typeof TripViewerWidget>>) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (detail) queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.DETAIL(TRIP_ID), detail)
    render(
        <TooltipProvider>
            <TripViewerWidget mode='member' tripId={TRIP_ID} printHref={PRINT_HREF} storageBaseUrl={null} {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const pressTab = (name: string) => act(async () => void fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 }))
const getSelectedTab = () => screen.getByRole('tab', { selected: true }).textContent

beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true
})

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    search = ''
    userState = { scheduleCheckedIds: ['item-0-0'], bookingCheckedIds: [], memos: {} }
    ;[fetchTripDetail, updateSearchParams, saveSharing, toggleSchedule, resetDay].forEach((fn) => fn.mockReset())
})

describe('구성원의 여행 보기', () => {
    test('주소의 보기와 날짜를 열고, 바꾸면 주소에 남긴다', async () => {
        search = 'view=itinerary&day=2'
        renderViewer(TRIP)
        expect(screen.queryByRole('heading', { name: '고베 하루' })).not.toBeNull()

        await pressTab(ko.tripViewer.views.bookings)
        expect(getSelectedTab()).toBe(ko.tripViewer.views.bookings)
        expect(updateSearchParams).toHaveBeenLastCalledWith({ view: 'bookings' })
    })

    test('주소의 값이 틀리면 첫 보기와 첫날을 연다', () => {
        search = 'view=none&day=9'
        renderViewer(TRIP)

        expect(getSelectedTab()).toBe(ko.tripViewer.views.itinerary)
        expect(screen.queryByRole('heading', { name: '난바 하루' })).not.toBeNull()
    })

    test('완료 숨기기는 눌러도 이름이 같고, 누른 상태만 바뀐다', async () => {
        renderViewer(TRIP)
        const getToggle = () => screen.getByRole('button', { name: ko.tripViewer.hideCompleted })
        expect(getToggle().getAttribute('aria-pressed')).toBe('false')
        expect(screen.queryByText('난바 점심')).not.toBeNull()

        await press(ko.tripViewer.hideCompleted)
        expect(getToggle().getAttribute('aria-pressed')).toBe('true')
        await waitFor(() => expect(screen.queryByText('난바 점심')).toBeNull())
        expect(screen.queryByText('난바 저녁')).not.toBeNull()
    })

    test('체크 초기화는 확인한 뒤에만 그날의 일정으로 보낸다', async () => {
        renderViewer(TRIP)
        await press(ko.tripViewer.resetChecks)
        expect(resetDay).not.toHaveBeenCalled()

        await press(ko.tripViewer.reset)
        expect(resetDay.mock.calls).toEqual([[{ dayId: 'day-0', scheduleItemIds: ['item-0-0', 'item-0-1'] }]])
    })

    test('소유자만 공개 스위치를 보고, 지금의 공유 이름과 함께 보낸다', () => {
        renderViewer(TRIP)
        fireEvent.click(screen.getByRole('switch'))

        expect(saveSharing.mock.calls).toEqual([[{ isPublic: true, slug: 'osaka' }]])
    })

    test('편집자는 편집만, 보는 사람은 인쇄만 할 수 있다', () => {
        renderViewer({ ...TRIP, viewerRole: 'editor' })
        expect(screen.queryByRole('switch')).toBeNull()
        expect(screen.getByRole('link', { name: ko.trips.card.edit }).getAttribute('href')).toBe('/trips/trip-1/edit')
    })

    test('보는 사람에게는 편집과 공개 스위치가 없다', () => {
        renderViewer({ ...TRIP, viewerRole: 'viewer' })
        expect(screen.queryByRole('switch')).toBeNull()
        expect(screen.queryByRole('link', { name: ko.trips.card.edit })).toBeNull()
        expect(screen.getByRole('link', { name: ko.tripViewer.printAll }).getAttribute('href')).toBe(PRINT_HREF)
    })

    test('조회에 실패하면 다시 시도할 수 있고, 성공하면 여행이 나온다', async () => {
        fetchTripDetail.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(TRIP)
        renderViewer()
        await waitFor(() => expect(screen.queryByText(ko.tripViewer.loadFailed)).not.toBeNull())

        await press(ko.common.actions.retry)
        await waitFor(() => expect(screen.queryByRole('heading', { name: '오사카' })).not.toBeNull())
    })
})

test('공유한 여행은 읽기만 하고, 보기를 바꿔도 주소를 그대로 둔다', async () => {
    search = 'view=bookings'
    renderViewer(undefined, {
        mode: 'public',
        tripId: undefined,
        initialTrip: TRIP,
        printHref: '/s/osaka/print',
    })
    expect(getSelectedTab()).toBe(ko.tripViewer.views.itinerary)
    expect(screen.getByRole('note').textContent).toBe(ko.tripViewer.publicNotice)
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.queryByRole('button', { name: ko.tripViewer.resetChecks })).toBeNull()

    await pressTab(ko.tripViewer.views.info)
    expect(getSelectedTab()).toBe(ko.tripViewer.views.info)
    expect(updateSearchParams).not.toHaveBeenCalled()
    expect(fetchTripDetail).not.toHaveBeenCalled()
})
