import { afterAll, beforeAll, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { TripSidebar } = await import('@features/trip/trip-viewer/trip-sidebar')

const originalEventTarget = globalThis.EventTarget
const LODGING = {
    id: 'hotel',
    tripId: 'trip',
    sortOrder: 0,
    name: '역 앞 호텔',
    nameLocal: null,
    address: null,
    accessNote: null,
    checkIn: null,
    checkOut: null,
    url: 'https://example.com/map',
    note: null,
}
const LINK = { id: 'pass', tripId: 'trip', sortOrder: 0, label: '교통권 안내', url: 'https://example.com/pass', description: '발권 위치' }
const PROPS = {
    eyebrow: null,
    periodNote: null,
    sidebarNote: null,
    completedCount: 1,
    totalCount: 4,
    destinations: [{ countryCode: 'JP', city: null }],
    flights: [],
    lodgings: [LODGING],
    sidebarLinks: [LINK],
    disclaimer: null,
    verifiedOn: '2026-10-01',
} satisfies ComponentProps<typeof TripSidebar>

beforeAll(() => {
    globalThis.EventTarget = window.EventTarget
})

afterAll(() => {
    globalThis.EventTarget = originalEventTarget
})

test('완료 비율과 확인한 날짜, 도시가 없는 목적지의 나라 이름을 보인다', () => {
    render(<TripSidebar {...PROPS} />)

    expect(screen.getByRole('progressbar', { name: '전체 일정 완료율' }).getAttribute('aria-valuenow')).toBe('25')
    expect(['1 / 4 일정 완료', '정보 확인 2026.10.01', '일본'].every((text) => screen.getByText(text))).toBe(true)
})

test('숙소와 링크는 새 탭으로 열린다', () => {
    render(<TripSidebar {...PROPS} />)

    expect(screen.getAllByRole('link').map((link) => [link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')])).toEqual([
        [LODGING.url, '_blank', 'noopener noreferrer'],
        [LINK.url, '_blank', 'noopener noreferrer'],
    ])
})

test('웹 주소가 아닌 숙소 주소와 링크는 글자로만 보인다', () => {
    const url = 'javascript:alert(1)'
    render(<TripSidebar {...PROPS} lodgings={[{ ...LODGING, url }]} sidebarLinks={[{ ...LINK, url }]} />)

    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect([url, LINK.label].every((text) => screen.getByText(text))).toBe(true)
})
