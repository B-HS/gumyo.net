import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import * as nextNavigation from 'next/navigation'
import type { PostPage } from '@entities/trip/community/community.type'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import ja from '@shared/trip/messages/ja.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { HUB_BOARD, HUB_POST_PAGE } from '@tests/support/trip/hub-community'

const push = mock()
const readPostPage = mock<(search: { boardKey: string; q: string; page: number }) => Promise<PostPage>>(async () => HUB_POST_PAGE)
let session: { user: { id: string } } | null = null

mockNextIntl(ja, 'ja')
mock.module('next/navigation', () => ({ ...nextNavigation, useRouter: () => ({ push }) }))
mock.module('@entities/trip/community/community.server', () => ({
    getBoardByKey: async (key: string) => (key === HUB_BOARD.key ? HUB_BOARD : null),
    readPostPage,
}))
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession: async () => session }))

const { default: BoardPage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/boards/[key]/page')

const createProps = (key: string, search: Record<string, string> = {}) => ({
    params: Promise.resolve({ locale: 'ja', key }),
    searchParams: Promise.resolve(search),
})
const renderBoard = async (search?: Record<string, string>) => render(await BoardPage(createProps('free', search)))

beforeEach(() => {
    session = null
    push.mockClear()
    readPostPage.mockClear()
})

describe('BoardPage', () => {
    test('/ja/boards/free 에서 검색해도 언어가 남는다', async () => {
        const { container } = await renderBoard()
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: ' 大阪 ' } })
        fireEvent.submit(screen.getByRole('search'))

        expect(container.querySelector('form')?.getAttribute('action')).toBe('/ja/boards/free')
        expect(push.mock.calls[0]?.[0]).toBe(`/ja/boards/free?q=${encodeURIComponent('大阪')}`)
    })

    test('기본 게시판의 이름은 화면의 언어로 보인다', async () => {
        await renderBoard()

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(ja.community.boards.free.name)
    })

    test('글쓰기는 비로그인이면 언어가 남은 돌아올 주소와 함께 로그인으로 간다', async () => {
        const { unmount } = await renderBoard()
        expect(screen.getByRole('link', { name: ja.community.board.writeSignedOut }).getAttribute('href')).toBe(
            `/ja/login?next=${encodeURIComponent('/ja/boards/free/new')}`,
        )
        unmount()

        session = { user: { id: 'viewer-1' } }
        await renderBoard()
        expect(screen.getByRole('link', { name: ja.community.board.write }).getAttribute('href')).toBe('/ja/boards/free/new')
    })

    test('쪽 이동은 검색어를 남기고 잘못된 쪽 값은 1쪽이다', async () => {
        readPostPage.mockResolvedValueOnce({ ...HUB_POST_PAGE, pagination: { page: 1, limit: 20, total: 45, totalPages: 3 } })
        await renderBoard({ q: 'a&b', page: 'x' })

        expect(readPostPage.mock.calls).toEqual([[{ boardKey: 'free', page: 1, q: 'a&b' }]])
        expect(screen.getByRole('link', { name: PAGE_NAV_TEXT.ja.next }).getAttribute('href')).toBe('/ja/boards/free?q=a%26b&page=2')
        expect(screen.getByText('全45件')).toBeDefined()
    })

    test('검색 결과가 없으면 검색어를 지우는 링크를, 글이 없으면 안내만 보인다', async () => {
        const emptyPage = { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }
        readPostPage.mockResolvedValueOnce(emptyPage).mockResolvedValueOnce(emptyPage)
        const { unmount } = await renderBoard({ q: '없는 말' })
        expect(screen.getByRole('link', { name: ja.community.search.reset }).getAttribute('href')).toBe('/ja/boards/free')
        unmount()

        await renderBoard()
        expect(screen.getByText(ja.community.empty.post)).toBeDefined()
        expect(screen.queryByRole('link', { name: ja.community.search.reset })).toBeNull()
    })

    test('없는 게시판은 404 이고 제목도 없는 게시판 문구이며 색인하지 않는다', async () => {
        await expect(BoardPage(createProps('missing'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')

        expect(await generateMetadata(createProps('missing'))).toMatchObject({
            title: ja.metadata.boardNotFound.title,
            robots: { index: false, follow: false },
        })
        expect(await generateMetadata(createProps('free'))).toMatchObject({
            title: ja.community.boards.free.name,
            description: ja.community.boards.free.description,
        })
    })
})
