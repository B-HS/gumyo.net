import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { PublicTripCard as PublicTripCardItem } from '@entities/trip/trip/trip.type'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { PublicTripCard } = await import('@features/trip/community/public-trip-card')

const TRIP: PublicTripCardItem = {
    id: 'trip-1',
    title: '오사카 여행 노트',
    eyebrow: 'KANSAI / OCTOBER 2026',
    destination: '간사이',
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    customNights: null,
    customDays: null,
    periodNote: null,
    likeCount: 7,
    shareSlug: 'osaka-2026',
    owner: { id: 'user-1', name: '현석', username: 'hyunseok', image: null },
    destinations: [
        { countryCode: 'JP', city: '오사카' },
        { countryCode: 'JP', city: null },
        { countryCode: 'KR', city: '서울' },
    ],
    flights: [
        { direction: 'inbound', departCode: 'KIX', arriveCode: 'ICN' },
        { direction: 'outbound', departCode: 'ICN', arriveCode: 'KIX' },
    ],
    updatedAt: '2026-09-09T00:00:00.000Z',
}

const readFact = (label: string) => screen.queryByText(label)?.nextElementSibling?.textContent

describe('PublicTripCard', () => {
    test('제목은 공개 여행으로, 작성자는 프로필로 간다', () => {
        render(<PublicTripCard trip={TRIP} />)
        const tripLink = screen.getByRole('link', { name: TRIP.title })
        const ownerLink = screen.getByRole('link', { name: '현석' })

        expect(tripLink.getAttribute('href')).toBe('/s/osaka-2026')
        expect(ownerLink.getAttribute('href')).toBe('/u/hyunseok')
        expect(tripLink.contains(ownerLink)).toBe(false)
    })

    test('나라, 머리말, 길이, 목적지, 기간, 노선, 좋아요 수를 보인다', () => {
        render(<PublicTripCard trip={TRIP} />)

        expect(screen.getAllByText(/^(JP|KR)$/).map(({ textContent }) => textContent)).toEqual(['JP', 'KR'])
        expect(screen.getByText('KANSAI / OCTOBER 2026')).toBeDefined()
        expect(screen.getByText('6박 7일')).toBeDefined()
        expect(['목적지', '기간', '경로'].map(readFact)).toEqual(['오사카, 일본, 서울', '2026.10.01 – 10.07 (목–수)', 'ICN → KIX'])
        expect(screen.getByText('좋아요').parentElement?.textContent).toBe('좋아요7')
    })

    test('도시, 머리말, 항공편이 없으면 목적지 글만 보이고 빈 자리를 그리지 않는다', () => {
        render(<PublicTripCard trip={{ ...TRIP, eyebrow: null, destinations: [{ countryCode: 'JP', city: null }], flights: [] }} />)

        expect(readFact('목적지')).toBe('간사이')
        expect(screen.queryByText('경로')).toBeNull()
        expect(screen.queryByText('KANSAI / OCTOBER 2026')).toBeNull()
    })
})
