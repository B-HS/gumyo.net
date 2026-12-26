import { describe, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { BOARD_CELL_LINKS, HUB_POST } from '@tests/support/trip/hub-community'

const readIntroHome = mock(async () => ({ recent: [], posts: [HUB_POST] }))

mock.module('@entities/trip/home/home.server', () => ({ readIntroHome }))
mockNextIntl(ko)

const { IntroCommunitySections } = await import('@widgets/trip/intro/intro-community-sections')

const renderSections = async () => render(await IntroCommunitySections({}))

describe('IntroCommunitySections', () => {
    test('최신 글 구역에 게시판으로 가는 링크와 글을 둔다', async () => {
        await renderSections()
        const section = within(screen.getByRole('region', { name: '커뮤니티 최신 글' }))

        BOARD_CELL_LINKS.forEach(({ name, href }) => expect(section.getByRole('link', { name }).getAttribute('href')).toBe(href))
        expect(section.getByRole('heading', { level: 3 }).textContent).toContain(HUB_POST.title)
    })

    test('구역 제목은 h2 이고 공개 여행이 없으면 안내를 보인다', async () => {
        await renderSections()

        expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['공개된 여행 일정', '커뮤니티 최신 글'])
        expect(within(screen.getByRole('region', { name: '공개된 여행 일정' })).getByText('아직 공개된 여행이 없습니다')).toBeDefined()
    })

    test('공개 여행과 글이 모두 없으면 그리지 않는다', async () => {
        readIntroHome.mockResolvedValueOnce({ recent: [], posts: [] })
        const { container } = await renderSections()

        expect(container.childElementCount).toBe(0)
    })
})
