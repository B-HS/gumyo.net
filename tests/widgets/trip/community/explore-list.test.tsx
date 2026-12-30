import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { PublicTripCardPage } from '@entities/trip/trip/trip.type'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const EMPTY_PAGE: PublicTripCardPage = { items: [], page: 1, pageSize: 20, total: 0, pageCount: 1 }
const TRIP: PublicTripCardPage['items'][number] = {
    id: 'trip-1',
    title: '오사카 여행 노트',
    eyebrow: null,
    destination: '오사카',
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    customNights: null,
    customDays: null,
    periodNote: null,
    likeCount: 0,
    shareSlug: 'osaka-2026',
    owner: { id: 'user-1', name: '현석', username: 'hyunseok', image: null },
    destinations: [],
    flights: [],
    updatedAt: '2026-09-09T00:00:00.000Z',
}

const readPublicTripPage = mock(async () => EMPTY_PAGE)
void mock.module('@entities/trip/trip/trip-explore.server', () => ({ readPublicTripPage }))
mockNextIntl(ko)

const { ExploreList } = await import('@widgets/trip/community/explore-list')

const readHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

beforeEach(() => {
    readPublicTripPage.mockReset()
    readPublicTripPage.mockResolvedValue(EMPTY_PAGE)
})

describe('ExploreList', () => {
    test('제목과 정렬을 그리고 지금 정렬을 표시한다. 여행이 없으면 쪽 이동이 없다', async () => {
        render(await ExploreList({ sort: 'recent', page: 1 }))

        expect(screen.getByRole('heading', { level: 1, name: '탐색' })).toBeDefined()
        expect(screen.getByRole('link', { name: '최신순' }).getAttribute('aria-current')).toBe('true')
        expect(screen.getByRole('link', { name: '인기순' }).getAttribute('aria-current')).toBeNull()
        expect(readHref('인기순')).toBe('/explore?sort=popular')
        expect(screen.getByRole('navigation', { name: ko.community.explore.sortAria }).closest('[data-slot=filter-bar]')?.className).toContain(
            'print:hidden',
        )
        expect(screen.getByText('아직 공개된 트립이 없습니다')).toBeDefined()
        expect(screen.queryByRole('navigation', { name: '페이지 이동' })).toBeNull()
    })

    test('쪽 이동은 정렬을 유지하고, 범위를 넘으면 저장소가 줄인 쪽을 보인다', async () => {
        readPublicTripPage.mockResolvedValue({ items: [TRIP], page: 3, pageSize: 20, total: 41, pageCount: 3 })
        render(await ExploreList({ sort: 'popular', page: 99 }))

        expect(readPublicTripPage).toHaveBeenCalledWith({ sort: 'popular', page: 99 })
        expect(readHref('이전 페이지')).toBe('/explore?sort=popular&page=2')
        expect(screen.getByRole('link', { name: '3페이지' }).getAttribute('aria-current')).toBe('page')
        expect(screen.getByText('전체 41건')).toBeDefined()
        expect(screen.getByRole('heading', { level: 2, name: TRIP.title })).toBeDefined()
    })
})
