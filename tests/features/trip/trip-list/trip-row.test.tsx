import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import messages from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { TripRow } = await import('@features/trip/trip-list/trip-row')

const TODAY = '2026-09-09'
const MENU_NAME = '오사카 여행 노트 메뉴 열기'

const TRIP: TripSummary = {
    id: 'trip-1',
    title: '오사카 여행 노트',
    eyebrow: 'KANSAI / OCTOBER 2026',
    destination: '오사카',
    departureAirportCode: null,
    startDate: '2026-10-01',
    endDate: '2026-10-07',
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

const renderRow = (trip: Partial<TripSummary> = {}, today: string | null = TODAY) => {
    const [onDelete, onToggleFavorite] = [mock(), mock()]
    const view = render(<TripRow trip={{ ...TRIP, ...trip }} today={today} onDelete={onDelete} onToggleFavorite={onToggleFavorite} />)
    return { ...view, onDelete, onToggleFavorite }
}

const openMenu = () => {
    fireEvent.keyDown(screen.getByRole('button', { name: MENU_NAME }), { key: 'Enter' })
    return screen.getAllByRole('menuitem').map(({ textContent }) => textContent)
}

describe('TripRow', () => {
    test('제목, 기간, 길이, 노선, 상태, 역할을 보이고 제목이 상세로 연결된다', () => {
        renderRow()

        expect(screen.getByRole('heading', { name: TRIP.title })).toBeDefined()
        expect(screen.getByRole('link').getAttribute('href')).toBe('/trips/trip-1')
        expect(screen.getByText('2026.10.01 – 10.07 (목–수)')).toBeDefined()
        expect(screen.getByText('6박 7일 · 일정 65 · 예매 9')).toBeDefined()
        expect(screen.getByText('ICN → KIX')).toBeDefined()
        expect(screen.getByText('예정 D-22')).toBeDefined()
        expect(screen.getByText('소유자')).toBeDefined()
    })

    test('오늘을 모르면 상태를 그리지 않는다', () => {
        renderRow({}, null)

        expect(screen.queryByText(/예정|진행 중|완료/)).toBeNull()
    })

    test('도시는 셋까지 보이고 나머지는 개수로 줄인다', () => {
        const destinations = ['오사카', '교토', '고베', '나라'].map((city) => ({ countryCode: 'JP', city }))
        const { container } = renderRow({ destinations })

        expect(container.textContent).toContain('JP 오사카 · JP 교토 · JP 고베 +1')
        expect(container.textContent).not.toContain('나라')
        expect(screen.getByRole('link').title).toContain('나라')
    })

    test.each([
        ['owner', ['열기', '편집', '삭제']],
        ['editor', ['열기', '편집']],
        ['viewer', ['열기']],
    ] as const)('%s 의 메뉴', (role, items) => {
        renderRow({ role })

        expect(openMenu()).toEqual([...items])
    })

    test('메뉴에서 삭제를 고르면 알린다', () => {
        const { onDelete } = renderRow()
        openMenu()
        fireEvent.click(screen.getByRole('menuitem', { name: '삭제' }))

        expect(onDelete).toHaveBeenCalledTimes(1)
    })

    test('별표의 이름과 눌림 상태가 바뀐다', () => {
        const { onToggleFavorite, unmount } = renderRow()
        const star = screen.getByRole('button', { name: '즐겨찾기 추가' })
        expect(star.getAttribute('aria-pressed')).toBe('false')
        fireEvent.click(star)
        expect(onToggleFavorite).toHaveBeenCalledTimes(1)
        unmount()

        renderRow({ isFavorite: true })
        expect(screen.getByRole('button', { name: '즐겨찾기 해제' }).getAttribute('aria-pressed')).toBe('true')
    })
})
