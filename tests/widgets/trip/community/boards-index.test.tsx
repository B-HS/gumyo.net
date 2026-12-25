import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { findBoards, findLatestPostsByBoard, MOCK_BOARD, MOCK_POST } from '@tests/support/trip/community-repository-mock'

mockNextIntl(ko)

const { BoardsIndex } = await import('@widgets/trip/community/boards-index')

const renderIndex = async (viewerId: string | null = null) => render(await BoardsIndex({ viewerId }))

describe('BoardsIndex', () => {
    test('화면 제목 아래에 게시판마다 구역을 그리고 게시판으로 가는 링크를 둔다', async () => {
        await renderIndex()
        const section = within(screen.getByRole('region', { name: MOCK_BOARD.name }))

        expect(screen.getByRole('heading', { level: 1, name: '게시판' })).toBeDefined()
        expect(section.getByRole('heading', { level: 2, name: MOCK_BOARD.name })).toBeDefined()
        expect(section.getByRole('link', { name: '자유게시판, 게시판 열기' }).getAttribute('href')).toBe('/boards/free')
    })

    test('글이 있는 구역은 글을, 없는 구역은 안내를 보인다', async () => {
        findBoards.mockResolvedValueOnce([MOCK_BOARD, { ...MOCK_BOARD, id: 'board-2', key: 'review', kind: 'review' }])
        findLatestPostsByBoard.mockResolvedValueOnce([MOCK_POST])
        await renderIndex('viewer-1')

        expect(within(screen.getByRole('region', { name: '자유게시판' })).getByRole('heading', { level: 3 }).textContent).toContain(MOCK_POST.title)
        expect(within(screen.getByRole('region', { name: '여행 후기' })).getByText('아직 등록된 글이 없습니다')).toBeDefined()
        expect(findLatestPostsByBoard.mock.calls.slice(-2)).toEqual([
            ['free', 5, 'viewer-1'],
            ['review', 5, 'viewer-1'],
        ])
    })
})
