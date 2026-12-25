import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { PublicTripCard as PublicTripCardItem } from '@entities/trip/trip/trip.type'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { PublicTripGrid } = await import('@features/trip/community/public-trip-grid')
const { PublicTripLines } = await import('@features/trip/community/public-trip-lines')

const EMPTY = { title: '아직 공개된 트립이 없습니다' }

const createTrip = (id: string): PublicTripCardItem => ({
    id,
    title: `트립 ${id}`,
    eyebrow: null,
    destination: '오사카',
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    customNights: null,
    customDays: null,
    periodNote: null,
    likeCount: 3,
    shareSlug: `slug-${id}`,
    owner: { id: 'user-1', name: '현석', username: 'hyunseok', image: null },
    destinations: [{ countryCode: 'JP', city: '오사카' }],
    flights: [],
    updatedAt: '2026-09-09T00:00:00.000Z',
})

describe.each([
    ['PublicTripGrid', PublicTripGrid],
    ['PublicTripLines', PublicTripLines],
])('%s', (_, TripList) => {
    test('여행마다 항목과 링크를 하나씩 그린다', () => {
        render(<TripList trips={[createTrip('a'), createTrip('b')]} label='공개 여행' empty={EMPTY} />)

        expect(screen.getByRole('list', { name: '공개 여행' }).childElementCount).toBe(2)
        expect(['트립 a', '트립 b'].map((name) => screen.getByRole('link', { name }).getAttribute('href'))).toEqual(['/s/slug-a', '/s/slug-b'])
    })

    test('여행이 없으면 목록 대신 안내를 보인다', () => {
        render(<TripList trips={[]} empty={EMPTY} />)

        expect(screen.getByText(EMPTY.title)).toBeDefined()
        expect(screen.queryByRole('list')).toBeNull()
    })
})

test('줄에는 목적지, 기간, 길이, 좋아요 수가 있다', () => {
    render(<PublicTripLines trips={[createTrip('a')]} empty={EMPTY} />)

    expect(screen.getByText('오사카 · 2026.10.01 – 10.07 (목–수) · 6박 7일')).toBeDefined()
    expect(screen.getByText('좋아요').parentElement?.textContent).toBe('좋아요3')
})
