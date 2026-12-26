import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, FC, ReactNode } from 'react'
import { aiGoalsQueryOptions } from '@entities/rbms/ai-goal/ai-goal.query-options'
import { dashboardOverviewQueryOptions } from '@entities/rbms/dashboard/dashboard.query-options'
import { playerRecentQueryOptions } from '@entities/rbms/player/player.query-options'
import { DASHBOARD_FILL_PANEL_CLASS_NAME, DASHBOARD_FULL_PANEL_CLASS_NAME, DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { fakeIntersectionObserver } from '@tests/support/fake-intersection-observer'
import { mockNextIntl } from '@tests/support/next-intl'
import * as fixture from '@tests/support/rbms/dashboard-fixture'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
const refresh = mock()
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ refresh }) }))

const { MemberDashboard } = await import('@widgets/rbms/home/member-dashboard')
const { HomeSkeleton } = await import('@widgets/rbms/home/home-skeleton')
const { ViewerGate } = await import('@features/rbms/viewer-gate/viewer-gate')
const { MemberGoalPanel } = await import('@widgets/rbms/home/member-goal-panel')

const { LOGIN_ID, USER_ID } = fixture
const { dashboard } = ko.pages
const SESSION_PATH = '/api/auth/get-session'
const TRAINING_PATH = '/api/fe/me/ai/training-charts'
const REFETCH_WAIT_MS = 50
const RECENT_PARAMS = { page: 1, limit: 20 }
const PANEL_TITLES = [
    dashboard.profile.title,
    dashboard.summary.title,
    dashboard.lamp.title,
    dashboard.tableProgress.title,
    dashboard.calendar.title,
    dashboard.recent.title,
    dashboard.danCourse.title,
    dashboard.weakness.title,
    dashboard.training.title,
    dashboard.week.title,
    dashboard.goal.title,
    dashboard.rival.title,
    dashboard.folderReplay.title,
    dashboard.aiStatus.title,
    dashboard.community.title,
]

type Answer = () => Response | Promise<Response>

const observers = fakeIntersectionObserver()
const originalFetch = globalThis.fetch
const requests: string[] = []
let answers: Record<string, Answer> = {}

const createUser = (id: string, loginId: string | null = LOGIN_ID) => ({
    user: { id, name: 'Alice', email: null, image: null, role: 'user', loginId },
})
const answerData = (data: unknown) => () => Response.json({ success: true, data })
const answerError = (code: string, status: number) => () => Response.json({ success: false, error: { code, message: '오류' } }, { status })
const createClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retryDelay: 0 } } })
const open = (ui: ReactNode, queryClient = createClient()) => ({ queryClient, ...render(ui, { wrapper: createQueryWrapper(queryClient) }) })
const enterScreen = () => act(() => observers.forEach(({ enter }) => enter()))
const readTitles = () => screen.queryAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)
const readRows = (name: string) => within(screen.getByRole('list', { name })).getAllByRole('listitem')

beforeEach(() => {
    requests.length = 0
    answers = {}
    refresh.mockClear()
    globalThis.fetch = Object.assign(async (input: RequestInfo | URL) => {
        const path = String(input)
        requests.push(path)
        return answers[path]?.() ?? new Promise<Response>(() => {})
    }, originalFetch)
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

const countPanelColumns = ({ classList }: Element, columns: number) => {
    if (classList.contains(DASHBOARD_FULL_PANEL_CLASS_NAME)) return columns
    if (columns >= 3 && classList.contains(DASHBOARD_WIDE_PANEL_CLASS_NAME)) return 2
    return columns >= 4 && classList.contains(DASHBOARD_FILL_PANEL_CLASS_NAME) ? 2 : 1
}

/** Places the panels as a dense grid does, each in the first free run of cells, and counts the cells left empty. */
const countEmptyCells = (spans: number[], columns: number) => {
    const rows: boolean[][] = []
    const place = (span: number, row: number): void => {
        const cells = (rows[row] ??= Array.from({ length: columns }, () => false))
        const start = cells.findIndex((_, index) => index + span <= columns && cells.slice(index, index + span).every((isTaken) => !isTaken))
        if (start < 0) return place(span, row + 1)
        cells.fill(true, start, start + span)
    }
    spans.forEach((span) => place(span, 0))
    return rows.flat().filter((isTaken) => !isTaken).length
}

describe('칸의 배치', () => {
    test('칸 열다섯 개를 정한 순서로 그린다', () => {
        open(<MemberDashboard loginId={LOGIN_ID} />)

        expect(readTitles()).toEqual(PANEL_TITLES)
    })

    test('열이 하나에서 넷까지 어느 수여도 빈자리가 없다', () => {
        const { container } = open(<MemberDashboard loginId={LOGIN_ID} />)
        const panels = [...(container.firstElementChild?.children ?? [])]

        expect(panels).toHaveLength(PANEL_TITLES.length)
        expect(
            [1, 2, 3, 4].map((columns) =>
                countEmptyCells(
                    panels.slice(0, -1).map((panel) => countPanelColumns(panel, columns)),
                    columns,
                ),
            ),
        ).toEqual([0, 0, 0, 0])
        expect(countEmptyCells([2, 2], 3)).toBe(2)
    })

    test('AI 와 라이벌의 칸은 가까워진 뒤에 읽고 훈련곡 목록은 한 번만 읽는다', async () => {
        answers = { [TRAINING_PATH]: answerData(fixture.trainingCharts) }
        const queryClient = createClient()
        queryClient.setQueryData(playerRecentQueryOptions(LOGIN_ID, RECENT_PARAMS).queryKey, {
            data: [
                fixture.createActivity('Trained', {
                    chart: { md5: '', sha256: fixture.TRAINED_SHA256, title: 'Trained', artist: 'R-BMS', level: 12 },
                }),
                fixture.createActivity('Plain'),
            ],
            pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
        })
        open(<MemberDashboard loginId={LOGIN_ID} />, queryClient)
        const readLazyRequests = () => requests.filter((path) => /\/ai\/(?!credentials|usage)|rivals/.test(path))
        expect(readLazyRequests()).toEqual([])

        enterScreen()
        await screen.findByText(`${dashboard.recent.training} · R-BMS`)

        expect(readLazyRequests().toSorted()).toEqual([
            '/api/fe/me/ai/gauge-advice',
            '/api/fe/me/ai/goals',
            '/api/fe/me/ai/judge-habit',
            '/api/fe/me/ai/profile',
            '/api/fe/me/ai/recommend',
            TRAINING_PATH,
            '/api/fe/me/ai/weekly',
            '/api/fe/me/dashboard/rivals?limit=10',
        ])
        expect(screen.getByText('artist')).toBeTruthy()
    })
})

describe('다른 사람의 자료', () => {
    const openHome = (queryClient = createClient()) => {
        const serverClient = createClient()
        serverClient.setQueryData(dashboardOverviewQueryOptions().queryKey, fixture.overview)
        return open(
            <ViewerGate userId={USER_ID} loginId={LOGIN_ID} fallback={<HomeSkeleton />}>
                <HydrationBoundary state={dehydrate(serverClient)}>
                    <MemberDashboard loginId={LOGIN_ID} />
                </HydrationBoundary>
            </ViewerGate>,
            queryClient,
        )
    }

    test('세션을 읽는 동안에는 서버가 그린 대로 보인다', () => {
        openHome()

        expect(readTitles()).toEqual(PANEL_TITLES)
    })

    test.each([
        ['로그아웃하면', null],
        ['다른 사람으로 바뀌면', createUser('someone-else')],
        ['게임 계정을 끊으면', createUser(USER_ID, null)],
        ['게임 계정을 바꾸면', createUser(USER_ID, 'bob')],
    ])('다른 탭에서 %s 칸과 조회 결과가 사라지고 홈을 다시 읽는다', async (_name, nextSession) => {
        answers = { [SESSION_PATH]: () => Response.json(createUser(USER_ID)) }
        const { queryClient } = openHome()
        await waitFor(() => expect(queryClient.getQueryData<unknown>(RBMS_QUERY_KEY.AUTH.SESSION)).toEqual(createUser(USER_ID)))
        expect(readTitles()).toEqual(PANEL_TITLES)
        expect(refresh).not.toHaveBeenCalled()

        answers = { [SESSION_PATH]: () => Response.json(nextSession) }
        await act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))

        await waitFor(() => expect(readTitles()).toEqual([]))
        expect(screen.getAllByRole('status', { name: ko.pages.shared.loading })).toHaveLength(4)
        expect(queryClient.getQueryData(RBMS_QUERY_KEY.DASHBOARD.OVERVIEW)).toBeUndefined()
        expect(refresh).toHaveBeenCalledTimes(1)
    })

    test('이미 다른 사람이면 서버가 읽은 자료를 저장하지 않고 아무것도 읽지 않는다', () => {
        const queryClient = createClient()
        queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, createUser('someone-else'))
        openHome(queryClient)

        expect(readTitles()).toEqual([])
        expect(queryClient.getQueryData(RBMS_QUERY_KEY.DASHBOARD.OVERVIEW)).toBeUndefined()
        expect(requests).toEqual([])
    })
})

describe('조회의 상태', () => {
    const GOALS_PATH = '/api/fe/me/ai/goals'

    test('서버에 아직 없는 주소는 준비되지 않았다고 알린다', async () => {
        answers = { [GOALS_PATH]: answerError('NOT_FOUND', 404) }
        open(<MemberGoalPanel />)
        enterScreen()

        expect(await screen.findByText(dashboard.notReady)).toBeTruthy()
        expect(screen.queryByRole('alert')).toBeNull()
        expect(screen.queryByText(dashboard.goal.empty)).toBeNull()
        expect(requests).toEqual([GOALS_PATH])
    })

    test.each([
        ['서버에 아직 없는 주소', 'NOT_FOUND', 404, dashboard.notReady, 1],
        ['다른 실패', 'INTERNAL_ERROR', 500, dashboard.goal.loadError, 2],
    ])('%s의 문구는 탭으로 돌아와도 다시 읽지 않고 그대로 둔다', async (_name, code, status, message, requestCount) => {
        answers = { [GOALS_PATH]: answerError(code, status) }
        open(<MemberGoalPanel />)
        enterScreen()
        await screen.findByText(message)
        expect(requests).toHaveLength(requestCount)

        await act(async () => {
            window.dispatchEvent(new Event('visibilitychange'))
            await Bun.sleep(REFETCH_WAIT_MS)
        })

        expect(screen.getByText(message)).toBeTruthy()
        expect(requests).toHaveLength(requestCount)
    })

    test('받은 자료가 오래되면 탭으로 돌아올 때 다시 읽는다', async () => {
        const queryClient = new QueryClient()
        queryClient.setQueryData(aiGoalsQueryOptions().queryKey, fixture.goals, { updatedAt: 0 })
        answers = { [GOALS_PATH]: answerData(fixture.goals) }
        open(<MemberGoalPanel />, queryClient)
        enterScreen()
        await waitFor(() => expect(requests).toHaveLength(1))
        await waitFor(() => expect(queryClient.isFetching()).toBe(0))

        act(() => {
            window.dispatchEvent(new Event('visibilitychange'))
        })

        await waitFor(() => expect(requests).toHaveLength(2))
    })

    test('실패하면 빈 목록이 아니라 오류를 보이고 다시 읽는다', async () => {
        answers = { [GOALS_PATH]: answerError('INTERNAL_ERROR', 500) }
        open(<MemberGoalPanel />)
        enterScreen()
        const alert = await screen.findByRole('alert')
        expect(alert.textContent).toContain(dashboard.goal.loadError)
        expect(screen.queryByText(dashboard.goal.empty)).toBeNull()

        answers = { [GOALS_PATH]: answerData([]) }
        act(() => screen.getByRole('button', { name: ko.pages.shared.retry }).click())

        expect(await screen.findByText(dashboard.goal.empty)).toBeTruthy()
    })

    test('받은 자료는 다시 읽다 실패해도 남는다', async () => {
        const queryClient = createClient()
        queryClient.setQueryData(aiGoalsQueryOptions().queryKey, fixture.goals)
        answers = { [GOALS_PATH]: answerError('INTERNAL_ERROR', 500) }
        open(<MemberGoalPanel />, queryClient)
        enterScreen()
        await act(() => queryClient.refetchQueries({ queryKey: aiGoalsQueryOptions().queryKey }))

        expect(requests).toEqual([GOALS_PATH, GOALS_PATH])
        expect(readRows(dashboard.goal.listLabel)).toHaveLength(5)
    })
})
