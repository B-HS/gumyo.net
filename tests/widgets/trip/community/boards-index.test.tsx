import { describe, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { HUB_BOARD, HUB_POST } from '@tests/support/trip/hub-community'

const readBoardPreviews = mock(async () => [
    { ...HUB_BOARD, posts: [HUB_POST] },
    { ...HUB_BOARD, key: 'review', kind: 'review', posts: [] },
])

mock.module('@entities/trip/community/community.server', () => ({ readBoardPreviews }))
mockNextIntl(ko)

const { BoardsIndex } = await import('@widgets/trip/community/boards-index')

const renderIndex = async () => render(await BoardsIndex({}))

describe('BoardsIndex', () => {
    test('화면 제목 아래에 게시판마다 구역을 그리고 게시판으로 가는 링크를 둔다', async () => {
        await renderIndex()
        const section = within(screen.getByRole('region', { name: HUB_BOARD.name }))

        expect(screen.getByRole('heading', { level: 1, name: '게시판' })).toBeDefined()
        expect(section.getByRole('heading', { level: 2, name: HUB_BOARD.name })).toBeDefined()
        expect(section.getByRole('link', { name: '자유게시판, 게시판 열기' }).getAttribute('href')).toBe('/boards/free')
    })

    test('글이 있는 구역은 글을, 없는 구역은 안내를 보인다', async () => {
        await renderIndex()

        expect(within(screen.getByRole('region', { name: '자유게시판' })).getByRole('heading', { level: 3 }).textContent).toContain(HUB_POST.title)
        expect(within(screen.getByRole('region', { name: '여행 후기' })).getByText('아직 등록된 글이 없습니다')).toBeDefined()
    })
})
