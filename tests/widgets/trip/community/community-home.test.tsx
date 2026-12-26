import { describe, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { BOARD_CELL_LINKS, EMPTY_COMMUNITY_HOME, HUB_POST } from '@tests/support/trip/hub-community'

mock.module('@entities/trip/home/home.server', () => ({ readCommunityHome: async () => ({ ...EMPTY_COMMUNITY_HOME, posts: [HUB_POST] }) }))
mockNextIntl(ko)

const { CommunityHome } = await import('@widgets/trip/community/community-home')

const renderHome = async () => render(await CommunityHome({}))

describe('CommunityHome', () => {
    test('제목 아래에 게시판으로 가는 링크를 둔다', async () => {
        await renderHome()
        const boards = within(screen.getByRole('navigation', { name: ko.community.boardCells.aria }))

        BOARD_CELL_LINKS.forEach(({ name, href }) => expect(boards.getByRole('link', { name }).getAttribute('href')).toBe(href))
    })

    test('화면 제목은 h1, 구역 제목은 h2 이고 구역마다 목록이나 안내를 보인다', async () => {
        await renderHome()

        expect(screen.getByRole('heading', { level: 1, name: '커뮤니티 홈' })).toBeDefined()
        expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
            '이번 주 여행 플랜',
            '이번 달 여행 플랜',
            '최신 글',
            '최신 후기',
            '최근 공개 트립',
            '인기 트립',
        ])
        expect(within(screen.getByRole('region', { name: '최신 글' })).getByRole('link', { name: HUB_POST.title })).toBeDefined()
        expect(within(screen.getByRole('region', { name: '인기 트립' })).getByText('아직 공개된 트립이 없습니다')).toBeDefined()
    })

    test('구역의 더 보기는 게시판과 탐색으로 간다', async () => {
        await renderHome()
        const links = screen.getAllByRole('link', { name: /, 더 보기$/ })

        expect(links.map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])).toEqual([
            ['최신 글, 더 보기', '/boards'],
            ['최신 후기, 더 보기', '/boards/review'],
            ['최근 공개 트립, 더 보기', '/explore'],
            ['인기 트립, 더 보기', '/explore?sort=popular'],
        ])
    })
})
