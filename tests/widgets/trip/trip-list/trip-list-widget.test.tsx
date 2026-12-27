import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import * as navigation from 'next/navigation'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import type { TripGlobeProps } from '@features/trip/globe/trip-globe'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const USER_ID = 'user-1'
const LIST_PATH = '/trips'
const ROUTE_KEY = 'ICN-KIX'

const fetchTripList = mock<() => Promise<TripSummary[]>>()
const deleteTripAction = mock()
const toggleFavoriteAction = mock()
const createTripFromTemplateAction = mock()
const router = { push: mock(), replace: mock(), refresh: mock(), prefetch: mock() }

const GlobeStub = ({ routes, selectedKey, onRouteSelect }: TripGlobeProps) =>
    routes.map(({ key = '' }) => (
        <button key={key} type='button' aria-pressed={selectedKey === key} onClick={() => onRouteSelect?.(key)}>
            {`지구본 ${key}`}
        </button>
    ))

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => LIST_PATH, useRouter: () => router }))
mock.module('@entities/trip/trip/trip.api', () => ({
    fetchTripList,
    fetchTripDetail: mock(),
    fetchTripLike: mock(),
    fetchTripMembers: mock(),
}))
mock.module('@entities/trip/trip/trip-favorite.api', () => ({ fetchFavoriteTrips: mock(async () => []) }))
mock.module('@entities/trip/trip/trip-favorite.action', () => ({ toggleFavoriteAction }))
mock.module('@entities/trip/trip/trip.action', () => ({
    createTripAction: mock(),
    createTripFromTemplateAction,
    deleteDayAction: mock(),
    deleteTripAction,
    exportTripAction: mock(),
    importTripAction: mock(),
    inviteMemberAction: mock(),
    removeInviteAction: mock(),
    removeMemberAction: mock(),
    reorderDaysAction: mock(),
    saveBookingsAction: mock(),
    saveDayAction: mock(),
    saveFlightsAction: mock(),
    saveInfoSectionsAction: mock(),
    saveLodgingsAction: mock(),
    saveScheduleKindsAction: mock(),
    saveSidebarAction: mock(),
    saveTripBasicsAction: mock(),
    toggleTripLikeAction: mock(),
    updateMemberRoleAction: mock(),
    updateShareSettingsAction: mock(),
}))
mock.module('@features/trip/globe/trip-globe-lazy', () => ({ TripGlobeLazy: GlobeStub }))
mockNextIntl(messages)
const { showError } = setUpFakeToast()

const { TripListWidget } = await import('@widgets/trip/trip-list/trip-list-widget')

notifyManager.setScheduler(queueMicrotask)
MotionGlobalConfig.skipAnimations = true

const OSAKA: TripSummary = {
    id: 'trip-1',
    title: '오사카 여행 노트',
    eyebrow: 'KANSAI / OCTOBER 2026',
    destination: '오사카',
    departureAirportCode: null,
    startDate: '2099-10-01',
    endDate: '2099-10-07',
    customNights: null,
    customDays: null,
    periodNote: null,
    role: 'owner',
    dayCount: 7,
    scheduleCount: 65,
    bookingCount: 9,
    updatedAt: '2026-09-09T00:00:00.000Z',
    isFavorite: false,
    isPublic: false,
    destinations: [{ countryCode: 'JP', city: '오사카' }],
    flights: [{ direction: 'outbound', departCode: 'ICN', arriveCode: 'KIX' }],
}
const TAIPEI: TripSummary = {
    ...OSAKA,
    id: 'trip-2',
    title: '타이베이 3일',
    startDate: '2020-01-01',
    endDate: '2020-01-03',
    flights: [],
    destinations: [{ countryCode: 'TW', city: null }],
}

const renderList = async (trips: TripSummary[] | null = [OSAKA, TAIPEI], initialRoute: string | null = null) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (trips) queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.LIST, trips)
    window.history.replaceState(null, '', initialRoute ? `${LIST_PATH}?route=${initialRoute}&keep=1` : LIST_PATH)
    await act(async () => render(<TripListWidget userId={USER_ID} initialRoute={initialRoute} />, { wrapper: createQueryWrapper(queryClient) }))
}

const listTitles = () => screen.queryAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)

const openDeleteDialog = async (title: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: `${title} 메뉴 열기` }), { key: 'Enter' })
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '삭제' })))
    return screen.getByRole('alertdialog')
}

beforeEach(() => {
    ;[fetchTripList, deleteTripAction, toggleFavoriteAction, createTripFromTemplateAction, router.push].forEach((fn) => fn.mockReset())
})

describe('노선', () => {
    test('없는 노선이면 전체를 보이고 주소에서 그 값만 뺀다', async () => {
        await renderList(undefined, 'ICN-ZZZ')

        expect(listTitles()).toEqual([OSAKA.title, TAIPEI.title])
        expect(window.location.search).toBe('?keep=1')
    })

    test('지구본의 노선을 누르면 걸러지고 다시 누르면 풀린다', async () => {
        await renderList()
        const route = screen.getByRole('button', { name: `지구본 ${ROUTE_KEY}` })

        fireEvent.click(route)
        expect(window.location.search).toBe(`?route=${ROUTE_KEY}`)
        await waitFor(() => expect(listTitles()).toEqual([OSAKA.title]))

        fireEvent.click(route)
        expect(window.location.search).toBe('')
        await waitFor(() => expect(listTitles()).toHaveLength(2))
    })

    test('지구본 없이도 노선을 고른다', async () => {
        await renderList()
        const field = screen.getByRole('combobox', { name: messages.trips.card.route })
        fireEvent.change(field, { target: { value: ROUTE_KEY } })
        await waitFor(() => expect(listTitles()).toEqual([OSAKA.title]))

        fireEvent.change(field, { target: { value: 'all' } })
        await waitFor(() => expect(listTitles()).toHaveLength(2))
    })

    test('조건 줄에서 노선을 빼면 초점이 목록으로 간다', async () => {
        await renderList(undefined, ROUTE_KEY)
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'ICN → KIX 필터 해제' })))

        expect(window.location.search).toBe('?keep=1')
        expect(document.activeElement).toBe(screen.getByRole('region', { name: '내 트립' }))
    })
})

test('맞는 여행이 없으면 조건을 지울 수 있다', async () => {
    await renderList()
    fireEvent.click(screen.getByRole('radio', { name: '진행 중' }))
    expect(screen.getByText('조건에 맞는 트립이 없습니다')).toBeDefined()

    fireEvent.click(screen.getByRole('button', { name: '조건 지우기' }))
    expect(listTitles()).toHaveLength(2)
})

test('거르기를 풀면 다시 나온 행도 보인다', async () => {
    await renderList()
    fireEvent.click(screen.getByRole('radio', { name: '완료' }))
    await waitFor(() => expect(listTitles()).toEqual([TAIPEI.title]))

    fireEvent.click(screen.getByRole('radio', { name: '전체' }))
    await waitFor(() => expect(screen.getAllByRole('listitem').map(({ style }) => style.opacity)).toEqual(['1', '1']))
})

test('여행이 없으면 안내의 버튼은 새 트립 하나이고 거르기는 없다', async () => {
    await renderList([])

    expect(screen.getByText('아직 트립이 없습니다')).toBeDefined()
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['모델 예시 트립 만들기'])
    expect(screen.queryByRole('radio')).toBeNull()
})

test('불러오지 못하면 안내하고 다시 시도하면 목록이 나온다', async () => {
    fetchTripList.mockRejectedValueOnce(new Error('failed'))
    fetchTripList.mockResolvedValueOnce([OSAKA])
    await renderList(null)
    await screen.findByText('트립 목록을 불러오지 못했습니다')

    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    await waitFor(() => expect(listTitles()).toEqual([OSAKA.title]))
})

describe('삭제', () => {
    test.each([
        ['공개한', true],
        ['비공개', false],
    ])('확인해야 %s 여행을 지우고, 지운 뒤 초점이 목록으로 돌아온다', async (_name, isPublic) => {
        deleteTripAction.mockResolvedValue({ success: true, data: { id: OSAKA.id } })
        fetchTripList.mockResolvedValue([TAIPEI])
        await renderList([{ ...OSAKA, isPublic }, TAIPEI])
        const dialog = await openDeleteDialog(OSAKA.title)
        expect(dialog.textContent).toContain(OSAKA.title)
        expect(deleteTripAction).not.toHaveBeenCalled()

        await act(async () => fireEvent.click(screen.getByRole('button', { name: '삭제' })))
        await waitFor(() => expect(screen.queryAllByRole('alertdialog')).toHaveLength(0))
        expect(deleteTripAction.mock.calls).toEqual([[OSAKA.id, isPublic]])
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: '내 트립' })))
    })

    test('취소하면 지우지 않고 초점이 메뉴 버튼으로 돌아온다', async () => {
        await renderList()
        await openDeleteDialog(OSAKA.title)
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '취소' })))

        await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe(`${OSAKA.title} 메뉴 열기`))
        expect(deleteTripAction).not.toHaveBeenCalled()
    })
})

test('별표는 바로 바뀌고 실패하면 되돌아간다', async () => {
    const pending = Promise.withResolvers<{ success: false; error: { code: string; message: string } }>()
    toggleFavoriteAction.mockReturnValue(pending.promise)
    fetchTripList.mockResolvedValue([OSAKA])
    await renderList([OSAKA])

    await act(async () => fireEvent.click(screen.getByRole('button', { name: '즐겨찾기 추가' })))
    expect(screen.getByRole('button', { name: '즐겨찾기 해제' })).toBeDefined()

    await act(async () => pending.resolve({ success: false, error: { code: 'INTERNAL_ERROR', message: '' } }))
    await waitFor(() => expect(screen.getByRole('button', { name: '즐겨찾기 추가' })).toBeDefined())
    expect(showError).toHaveBeenCalledTimes(1)
})

test('예시를 만들면 그 여행으로 간다', async () => {
    createTripFromTemplateAction.mockResolvedValue({ success: true, data: { id: 'sample' } })
    fetchTripList.mockResolvedValue([OSAKA])
    await renderList([])
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '모델 예시 트립 만들기' })))

    await waitFor(() => expect(router.push.mock.calls[0]?.[0]).toBe('/trips/sample'))
})
