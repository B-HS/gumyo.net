import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { PostList, PostSummary } from '@entities/iidx-rank/board/board.dto'
import { AppShell } from '@features/app-shell/app-shell'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IdentityTransitionProvider } from '@shared/iidx-rank/providers/identity-transition-provider'
import { SocialProvidersProvider } from '@shared/iidx-rank/providers/social-providers-provider'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const originalFetch = globalThis.fetch
const LABELS = { navigation: '', description: '', open: '', close: '', expand: '', collapse: '' }
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

let sessionUser: { id: string } | null = null
const respondSession = async () => Response.json(sessionUser && { session: { id: 'session-1' }, user: sessionUser })
let authClient = createTestAuthClient(respondSession)
const fetchBoardPosts = mock<() => Promise<Response>>()

mockNextIntl(ko)
mock.module('@entities/auth/auth-client', () => ({ authClient: { useSession: () => authClient.useSession() } }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { BoardList } = await import('@widgets/iidx-rank/board-list/board-list')

const createPost = (index: number, post: Partial<PostSummary> = {}): PostSummary => ({
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    kind: 'general',
    title: `글 ${index}`,
    author: { handle: 'other_player', name: '다른 사람', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: '2026-12-25T00:30:00.000Z',
    updatedAt: '2026-12-25T00:30:00.000Z',
    ...post,
})

const createList = ({ notices = [], posts = [], page = 1, total = posts.length }: Partial<PostList> & { page?: number; total?: number }) => ({
    notices,
    posts,
    pagination: { page, limit: 20, total, totalPages: Math.ceil(total / 20) },
})

const renderList = ({ page = 1, list, initialUserId = null }: { page?: number; list?: PostList; initialUserId?: string | null }) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Number.POSITIVE_INFINITY } } })
    if (list) queryClient.setQueryData(IIDX_QUERY_KEY.BOARD.POSTS({ page }), list)

    render(
        <QueryClientProvider client={queryClient}>
            <TooltipProvider>
                <IdentityTransitionProvider>
                    <SocialProvidersProvider providers={[]}>
                        <AppShell brand='' nav='' footer='' labels={LABELS} cookieName='test_board'>
                            <BoardList page={page} initialUserId={initialUserId} />
                        </AppShell>
                    </SocialProvidersProvider>
                </IdentityTransitionProvider>
            </TooltipProvider>
        </QueryClientProvider>,
    )
}

beforeEach(() => {
    sessionUser = null
    authClient = createTestAuthClient(respondSession)
    fetchBoardPosts.mockReset()
    globalThis.fetch = Object.assign(fetchBoardPosts, { preconnect: () => undefined })
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

describe('게시판 목록', () => {
    test('공지와 글을 이름 있는 구역으로 나누고 글마다 링크와 시각을 보인다', () => {
        renderList({ list: createList({ notices: [createPost(1, { kind: 'notice', title: '점검' })], posts: [createPost(2, { commentCount: 3 })] }) })

        const notices = within(screen.getByRole('region', { name: ko.board.noticesHeading }))
        const posts = within(screen.getByRole('region', { name: ko.board.postsHeading }))
        expect(notices.getByRole('link', { name: '점검' })).toBeDefined()
        expect(notices.getByText(ko.board.noticeBadge, { selector: 'li *' })).toBeDefined()
        expect(posts.getByRole('link', { name: '글 2' }).getAttribute('href')).toBe(`/board/${createPost(2).id}`)
        expect(posts.getByText('2026.12.25 09:30')).toBeDefined()
        expect(posts.queryByText(ko.board.noticeBadge)).toBeNull()
    })

    test('글이 없으면 첫 글을 권하고 첫 쪽 버튼은 없다', () => {
        renderList({ list: createList({}) })

        expect(screen.getByText(ko.board.listEmptyTitle)).toBeDefined()
        expect(screen.queryByRole('link', { name: ko.board.firstPage })).toBeNull()
    })

    test('범위를 넘은 쪽은 첫 쪽으로 가는 버튼과 눌리는 이전 버튼이 있다', () => {
        renderList({ page: 9, list: createList({ page: 9, total: 21 }) })

        expect(screen.getByText(ko.board.pageEmptyTitle)).toBeDefined()
        expect(screen.getByRole('link', { name: ko.board.firstPage }).getAttribute('href')).toBe('/board')
        expect(screen.getByRole('link', { name: ko.board.paginationPrevious }).getAttribute('href')).toBe('/board')
    })

    test('불러오지 못하면 다시 시도할 수 있다', async () => {
        fetchBoardPosts.mockImplementationOnce(async () => createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
        fetchBoardPosts.mockImplementation(async () => createDataResponse(createList({ posts: [createPost(1)] })))
        renderList({})

        expect(screen.getByRole('status', { name: ko.board.listLoading })).toBeDefined()
        expect(await screen.findByText(ko.board.listLoadErrorTitle)).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: ko.common.retry }))
        expect(await screen.findByRole('link', { name: '글 1' })).toBeDefined()
    })

    test('세션이 서버가 읽은 사용자와 다르면 앞 사람의 목록을 감춘다', async () => {
        renderList({ initialUserId: VIEWER_ID, list: createList({ posts: [createPost(1)] }) })
        expect(screen.getByRole('link', { name: '글 1' })).toBeDefined()

        expect(await screen.findByRole('status', { name: ko.board.listLoading })).toBeDefined()
        expect(screen.queryByRole('link', { name: '글 1' })).toBeNull()
    })
})

describe('글쓰기', () => {
    test('비로그인은 로그인 창을 연다', async () => {
        renderList({ list: createList({}) })
        fireEvent.click(screen.getByRole('button', { name: ko.board.write }))

        expect(await screen.findByRole('dialog')).toBeDefined()
    })

    test('로그인하면 글쓰기 화면으로 가는 링크다', () => {
        sessionUser = { id: VIEWER_ID }
        renderList({ initialUserId: VIEWER_ID, list: createList({}) })

        expect(screen.getByRole('link', { name: ko.board.write }).getAttribute('href')).toBe('/board/new')
    })
})
