import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MyBoardActivity, MyPostComment } from '@entities/iidx-rank/board/board.dto'
import type { Catalog } from '@entities/iidx-rank/catalog/catalog.dto'
import type { Checker } from '@entities/iidx-rank/checker/checker.dto'
import type { ImportStatus } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX } from '@shared/iidx-rank/constants/site'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const request = mock<(input: RequestInfo | URL) => Promise<Response>>()
const originalFetch = globalThis.fetch
const LinkStub: FC<ComponentProps<'a'>> = ({ onClick, ...props }) => (
    <a
        {...props}
        onClick={(event) => {
            event.preventDefault()
            onClick?.(event)
        }}
    />
)

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { HomeMemberDashboard } = await import('@widgets/iidx-rank/home-dashboard/home-member-dashboard')

const USER_ID = '00000000-0000-4000-8000-000000000001'
const CHART_ID = `chart-${'1'.padStart(32, '0')}`
const POST_ID = '00000000-0000-4000-8000-000000000010'
const OTHER_POST_ID = '00000000-0000-4000-8000-000000000011'
const TIME = '2026-12-25T00:30:00.000Z'
const SEEN_KEY = DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX + USER_ID
const AUTHOR = { handle: 'writer', name: '글쓴이', avatarUrl: null, isPublic: true }

const CATALOG: Catalog = {
    charts: [
        {
            id: CHART_ID,
            title: '첫 곡',
            difficulty: 'A',
            version: '1st style',
            normalRank: 'A',
            hardRank: 'S+',
            normalPersonal: false,
            hardPersonal: false,
        },
    ],
    source: { updatedAt: null, fetchedAt: null, chartCount: 1, status: 'ready', url: 'https://example.com/' },
}

const CHECKER: Checker = {
    userId: USER_ID,
    records: [{ chartId: CHART_ID, lamp: 'HARD', scoreGrade: 'AA', exScore: 1234, missCount: 5, source: 'eamusement', memo: '', updatedAt: TIME }],
}

const LATEST_IMPORT: ImportStatus = {
    importedAt: TIME,
    channel: 'extension',
    receivedCount: 3,
    matchedCount: 2,
    changedCount: 1,
    player: { djName: 'TESTER', iidxId: '1234-5678', danRank: '中伝', djPoint: 100, playCountSp: 10, playCountDp: null },
    notesRadar: { 'NOTES': 100, 'CHORD': 90, 'PEAK': 80, 'CHARGE': 70, 'SCRATCH': 60, 'SOF-LAN': null },
}

const MY_PROFILE = { userId: USER_ID, handle: 'tester', name: '시험 회원', bio: '', avatarKey: null, avatarUrl: null, isPublic: true }
const PROFILE = {
    handle: 'tester',
    name: '시험 회원',
    avatarUrl: null,
    isPublic: true,
    bio: '',
    followerCount: 2,
    followingCount: 3,
    playedCount: 1,
    isOwner: true,
    isFollowing: false,
    eamusement: null,
}

const createComment = (index: number, postId: string): MyPostComment => ({
    id: `00000000-0000-4000-8000-00000000010${index}`,
    postId,
    postTitle: '내 글',
    author: AUTHOR,
    excerpt: `댓글 ${index}`,
    createdAt: TIME,
})

const ACTIVITY: MyBoardActivity = {
    posts: [{ id: POST_ID, kind: 'general', title: '내 글', author: AUTHOR, commentCount: 2, createdAt: TIME, updatedAt: TIME }],
    comments: [createComment(1, POST_ID), createComment(2, POST_ID), createComment(3, OTHER_POST_ID)],
}

const RESPONSES = {
    '/api/catalog': () => createDataResponse(CATALOG),
    '/api/records': () => createDataResponse(CHECKER),
    '/api/import/status': () => createDataResponse({ latest: LATEST_IMPORT }),
    '/api/profiles/me': () => createDataResponse(MY_PROFILE),
    '/api/profiles/tester': () => createDataResponse(PROFILE),
    '/api/board/mine': () => createDataResponse(ACTIVITY),
}

const fail = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')

const respondWith = (overrides: Partial<typeof RESPONSES> = {}) => {
    const responses = new Map(Object.entries({ ...RESPONSES, ...overrides }))
    request.mockImplementation(async (input) => {
        const { pathname } = new URL(input instanceof Request ? input.url : input, 'http://localhost')
        return (responses.get(pathname) ?? fail)()
    })
}

const renderDashboard = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <HomeMemberDashboard userId={USER_ID} initialProfile={null} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return queryClient
}

const getPanel = (name: string) => within(screen.getByRole('region', { name }))
const getNewBadges = () => getPanel(ko.home.boardTitle).queryAllByText(ko.home.commentNew)

beforeEach(() => {
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
    window.localStorage.clear()
})

afterEach(() => {
    request.mockReset()
    globalThis.fetch = originalFetch
})

test('여섯 칸에 내 정보와 기록과 게시판 활동을 채운다', async () => {
    respondWith()
    renderDashboard()

    const profile = getPanel(ko.home.profileTitle)
    expect(await profile.findByText('TESTER')).toBeTruthy()
    expect(await profile.findByText(/팔로워 2명/)).toBeTruthy()
    expect(profile.getByRole('link', { name: ko.navigation.myPage }).getAttribute('href')).toBe('/u/tester')
    expect(getPanel(ko.settings.eamusementRadarTitle).getByRole('img').getAttribute('aria-label')).toContain('NOTES 100')

    const recent = getPanel(ko.home.recentTitle)
    expect(await recent.findByText(/첫 곡/)).toBeTruthy()
    expect(recent.getByRole('link', { name: ko.home.viewAllName.replace('{name}', ko.home.recentTitle) }).getAttribute('href')).toBe(
        '/u/tester?tab=records',
    )
    expect(getPanel(ko.home.lampTitle).getByText('100%')).toBeTruthy()

    const rank = getPanel(ko.home.rankTitle)
    expect(rank.getByRole('region', { name: ko.home.rankHardTitle })).toBeTruthy()
    fireEvent.click(rank.getByRole('radio', { name: ko.checker.normalModeShort }))
    expect(rank.getByRole('region', { name: ko.home.rankNormalTitle })).toBeTruthy()
})

test('댓글을 열면 그 글의 댓글만 읽은 것이 되고, 모두 확인하면 표시가 사라진다', async () => {
    respondWith()
    renderDashboard()

    await waitFor(() => expect(getNewBadges()).toHaveLength(3))
    fireEvent.click(getPanel(ko.home.boardTitle).getByRole('link', { name: /댓글 1/ }))
    expect(getNewBadges()).toHaveLength(1)

    fireEvent.click(getPanel(ko.home.boardTitle).getByRole('button', { name: ko.home.markAllSeen }))
    expect(getNewBadges()).toHaveLength(0)
    expect(getPanel(ko.home.boardTitle).queryByRole('button', { name: ko.home.markAllSeen })).toBeNull()
    expect(JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? '')).toEqual({ seenAt: TIME, seenCommentIds: [] })
})

test('다른 탭에서 확인한 댓글도 바로 읽은 것이 된다', async () => {
    respondWith()
    renderDashboard()

    await waitFor(() => expect(getNewBadges()).toHaveLength(3))
    window.localStorage.setItem(SEEN_KEY, JSON.stringify({ seenAt: TIME, seenCommentIds: [] }))
    act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key: SEEN_KEY }))
    })
    expect(getNewBadges()).toHaveLength(0)
})

test('가져온 기록과 쓴 글이 없으면 안내를 보이고 설치 버튼은 하나다', async () => {
    respondWith({
        '/api/records': () => createDataResponse({ userId: USER_ID, records: [] }),
        '/api/import/status': () => createDataResponse({ latest: null }),
        '/api/board/mine': () => createDataResponse({ posts: [], comments: [] }),
    })
    renderDashboard()

    const profile = getPanel(ko.home.profileTitle)
    expect(await profile.findByText(ko.home.importEmptyTitle)).toBeTruthy()
    expect(profile.getAllByRole('link', { name: new RegExp(ko.extension.install) })).toHaveLength(1)
    expect(getPanel(ko.settings.eamusementRadarTitle).getByText(ko.settings.eamusementRadarEmpty)).toBeTruthy()
    expect(await screen.findByText(ko.profile.recordsEmptyTitle)).toBeTruthy()
    expect(await screen.findByText(ko.home.myPostsEmpty)).toBeTruthy()
    expect(screen.getByText(ko.home.myCommentsEmpty)).toBeTruthy()
})

test('실패한 칸만 다시 시도하고, 이미 받은 자료는 재조회가 실패해도 남는다', async () => {
    respondWith({ '/api/board/mine': fail })
    const queryClient = renderDashboard()

    const board = getPanel(ko.home.boardTitle)
    expect(await board.findByText(ko.home.boardLoadError)).toBeTruthy()
    expect(await getPanel(ko.home.recentTitle).findByText(/첫 곡/)).toBeTruthy()

    respondWith()
    fireEvent.click(board.getByRole('button', { name: ko.common.retry }))
    expect(await board.findByRole('link', { name: /댓글 3/ })).toBeTruthy()

    request.mockImplementation(async () => fail())
    await act(() => queryClient.refetchQueries())
    expect(board.getByRole('link', { name: /댓글 3/ })).toBeTruthy()
    expect(getPanel(ko.home.profileTitle).getByText('TESTER')).toBeTruthy()
    expect(getPanel(ko.home.recentTitle).getByText(/첫 곡/)).toBeTruthy()
})
