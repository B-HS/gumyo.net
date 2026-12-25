import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { Catalog, Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { PostList, PostSummary } from '@entities/iidx-rank/board/board.dto'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const request = mock<(input: RequestInfo | URL) => Promise<Response>>()
const originalFetch = globalThis.fetch
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
setUpFakeToast()
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json({})) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { HomeGuestDashboard } = await import('@widgets/iidx-rank/home-dashboard/home-guest-dashboard')

const createChart = (index: number, chart: Partial<Chart>): Chart => ({
    id: `chart-${String(index).padStart(32, '0')}`,
    title: `곡 ${index}`,
    difficulty: 'A',
    version: '1st style',
    normalRank: 'A',
    hardRank: 'S+',
    normalPersonal: false,
    hardPersonal: false,
    ...chart,
})

const CHARTS = [
    createChart(1, { normalPersonal: true }),
    createChart(2, { difficulty: 'H' }),
    createChart(3, { version: 'substream', normalRank: null }),
]

const createCatalog = (charts: Chart[]): Catalog => ({
    charts,
    source: {
        updatedAt: null,
        fetchedAt: null,
        chartCount: charts.length,
        status: charts.length > 0 ? 'ready' : 'empty',
        url: 'https://example.com/',
    },
})

const createPost = (id: string, post: Pick<PostSummary, 'kind' | 'title'>): PostSummary => ({
    ...post,
    id,
    author: { handle: 'writer', name: '글쓴이', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: '2026-12-25T00:30:00.000Z',
    updatedAt: '2026-12-25T00:30:00.000Z',
})

const NOTICE = createPost('00000000-0000-4000-8000-000000000001', { kind: 'notice', title: '점검 안내' })
const POST = createPost('00000000-0000-4000-8000-000000000002', { kind: 'general', title: '첫 글' })

const createPostList = (notices: PostSummary[], posts: PostSummary[]): PostList => ({
    notices,
    posts,
    pagination: { page: 1, limit: 20, total: posts.length, totalPages: 1 },
})

const respondWith = (catalog: () => Response, posts: () => Response) =>
    request.mockImplementation(async (input) => (String(input).includes('/api/board') ? posts() : catalog()))

const renderDashboard = () =>
    render(<HomeGuestDashboard />, { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) })

const getPanel = (name: string) => within(screen.getByRole('region', { name }))
const readBars = (panel: string, list: string) =>
    getPanel(panel)
        .getAllByRole('listitem')
        .filter((item) => item.closest('section') === getPanel(panel).getByRole('region', { name: list }))
        .map((item) => item.textContent)

beforeEach(() => {
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
})

afterEach(() => {
    request.mockReset()
    globalThis.fetch = originalFetch
})

test('곡 목록을 세고 공지와 글을 나눠 보인다', async () => {
    respondWith(
        () => createDataResponse(createCatalog(CHARTS)),
        () => createDataResponse(createPostList([NOTICE], [POST])),
    )
    renderDashboard()

    await waitFor(() =>
        expect(readBars(ko.home.compositionTitle, ko.checker.difficultyLabel)).toEqual([
            `${ko.difficulty.H}1`,
            `${ko.difficulty.A}2`,
            `${ko.difficulty.L}0`,
        ]),
    )
    expect(readBars(ko.home.compositionTitle, ko.checker.personalCharts)).toEqual([`${ko.checker.normalModeShort}1`, `${ko.checker.hardModeShort}0`])
    expect(readBars(ko.home.rankCountTitle, ko.checker.hardModeShort)[0]).toBe('S+3')
    expect(readBars(ko.home.rankCountTitle, ko.checker.normalModeShort)).toContain('A2')
    expect(getPanel(ko.home.sourceTitle).getByText(ko.home.versionCount).parentElement?.textContent).toContain('2')

    const notices = getPanel(ko.board.noticesHeading)
    expect(await notices.findByRole('link', { name: new RegExp(NOTICE.title) })).toHaveProperty('pathname', `/board/${NOTICE.id}`)
    expect(notices.queryByText('글쓴이')).toBeNull()
    expect(notices.getByRole('link', { name: ko.home.viewAllName.replace('{name}', ko.board.noticesHeading) }).getAttribute('href')).toBe('/board')
    expect(getPanel(ko.home.recentPostsTitle).getByText('글쓴이')).toBeTruthy()
})

test('곡 목록, 공지, 글이 비면 칸마다 빈 상태를 보인다', async () => {
    respondWith(
        () => createDataResponse(createCatalog([])),
        () => createDataResponse(createPostList([], [])),
    )
    renderDashboard()

    expect(await screen.findAllByText(ko.checker.emptyCatalogTitle)).toHaveLength(3)
    expect(await screen.findByText(ko.home.noticesEmpty)).toBeTruthy()
    expect(screen.getByText(ko.board.listEmptyTitle)).toBeTruthy()
})

test('조회가 실패하면 칸마다 알리고 다시 시도하면 채운다', async () => {
    const fail = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')
    respondWith(fail, fail)
    renderDashboard()

    expect(await screen.findAllByText(ko.home.catalogLoadError)).toHaveLength(3)
    expect(await screen.findAllByText(ko.board.listLoadErrorTitle)).toHaveLength(2)

    respondWith(fail, () => createDataResponse(createPostList([], [POST])))
    fireEvent.click(getPanel(ko.board.noticesHeading).getByRole('button', { name: ko.common.retry }))

    expect(await screen.findByText(ko.home.noticesEmpty)).toBeTruthy()
    expect(getPanel(ko.home.recentPostsTitle).getByText(POST.title)).toBeTruthy()
    expect(screen.getAllByText(ko.home.catalogLoadError)).toHaveLength(3)
})

test('소개 칸에서 로그인 대화상자를 열고 난이도표로 간다', () => {
    respondWith(
        () => createDataResponse(createCatalog([])),
        () => createDataResponse(createPostList([], [])),
    )
    renderDashboard()
    const intro = getPanel(ko.home.guestIntroTitle)

    expect(intro.getByRole('link', { name: ko.home.openTable }).getAttribute('href')).toBe('/table')
    fireEvent.click(intro.getByRole('button', { name: ko.home.guestSignIn }))
    expect(screen.getByRole('dialog', { name: ko.auth.signInTitle })).toBeTruthy()
})
