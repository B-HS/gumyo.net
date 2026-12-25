import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { FC, PropsWithChildren } from 'react'
import * as sonner from 'sonner'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Catalog, Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import { DEFAULT_DISPLAY_PREFERENCES } from '@shared/iidx-rank/constants/display'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'
import ko from '@shared/iidx-rank/messages/ko.json'
import { CheckerViewProvider } from '@shared/iidx-rank/providers/checker-view-provider'
import { IdentityTransitionProvider } from '@shared/iidx-rank/providers/identity-transition-provider'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const VIEWER_ID = '00000000-0000-4000-8000-00000000000a'
const SESSION = { session: { id: 'session-1' }, user: { id: VIEWER_ID } }

const createChart = (digit: string, title: string): Chart => ({
    id: `chart-${digit.repeat(32)}`,
    title,
    difficulty: 'A',
    version: 'tricoro',
    normalRank: 'S',
    hardRank: 'A',
    normalPersonal: false,
    hardPersonal: false,
})
const CLEARED_CHART = createChart('1', 'Alpha')
const NEW_CHART = createChart('2', 'Beta')
const LOCKED_CHART = createChart('3', 'Gamma')
const CATALOG: Catalog = {
    charts: [CLEARED_CHART, NEW_CHART, LOCKED_CHART],
    source: { updatedAt: null, fetchedAt: null, chartCount: 3, status: 'ready', url: 'https://example.com/' },
}
const createRecord = (chart: Chart, lamp: ChartRecord['lamp']): ChartRecord => ({
    chartId: chart.id,
    lamp,
    scoreGrade: null,
    exScore: null,
    missCount: null,
    source: 'manual',
    memo: '',
    updatedAt: '2026-12-25T00:00:00.000Z',
})
const CHECKER = { userId: VIEWER_ID, records: [createRecord(CLEARED_CHART, 'EASY'), createRecord(LOCKED_CHART, 'FULL_COMBO')] }

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const showInfo = mock()
const originalFetch = globalThis.fetch

let respondToSession: () => Response
let respondToRead: () => Response
let authClient = createTestAuthClient(async () => respondToSession())

mockNextIntl(ko)
mock.module('sonner', () => ({ ...sonner, toast: { success: mock(), error: mock(), info: showInfo } }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { useSession: () => authClient.useSession() } }))
mock.module('@widgets/iidx-rank/auth/auth-dialog', () => ({
    AuthDialog: ({ open }: { open: boolean }) => (open ? <div role='dialog' aria-label={ko.navigation.signIn} /> : null),
}))

const { CheckerWorkspace } = await import('@widgets/iidx-rank/checker-workspace/checker-workspace')

type OpenOptions = { userId?: string | null; hasRecords?: boolean }

const open = ({ userId = VIEWER_ID, hasRecords = true }: OpenOptions = {}) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(IIDX_QUERY_KEY.CATALOG.LIST, CATALOG)
    if (userId) queryClient.setQueryData(IIDX_QUERY_KEY.PREFERENCES.DISPLAY(userId), { userId, preferences: DEFAULT_DISPLAY_PREFERENCES })
    if (userId && hasRecords) queryClient.setQueryData(IIDX_QUERY_KEY.CHECKER.RECORDS(userId), CHECKER)

    const QueryWrapper = createQueryWrapper(queryClient)
    const Wrapper: FC<PropsWithChildren> = ({ children }) => (
        <QueryWrapper>
            <TooltipProvider>
                <IdentityTransitionProvider>
                    <CheckerViewProvider>{children}</CheckerViewProvider>
                </IdentityTransitionProvider>
            </TooltipProvider>
        </QueryWrapper>
    )
    const table = (
        <CheckerWorkspace
            initialUserId={userId}
            initialIsAdmin={false}
            initialPreferences={DEFAULT_DISPLAY_PREFERENCES}
            initialAnonymousPreferences={null}
        />
    )
    const { rerender } = render(table, { wrapper: Wrapper })

    return { queryClient, leave: () => rerender(<p>게시판</p>), comeBack: () => rerender(table) }
}

const findCard = (chart: Chart, lamp: ChartRecord['lamp']) =>
    screen.findByRole<HTMLButtonElement>('button', { name: [chart.title, ko.difficulty.A, ko.lamp[lamp]].join(' · ') })
const findUsableCard = async (chart: Chart, lamp: ChartRecord['lamp']) => {
    await waitFor(async () => expect((await findCard(chart, lamp)).disabled).toBe(false))
    return findCard(chart, lamp)
}
const getSaves = (path: string) => request.mock.calls.filter(([input, init]) => String(input).includes(path) && (init?.method ?? 'GET') !== 'GET')
const failWithServerError = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')

beforeEach(() => {
    respondToSession = () => Response.json(SESSION)
    respondToRead = () => createDataResponse(CHECKER)
    authClient = createTestAuthClient(async () => respondToSession())
    showInfo.mockReset()
    request.mockReset()
    request.mockImplementation(async (_input, init) =>
        (init?.method ?? 'GET') === 'GET' ? respondToRead() : createDataResponse(createRecord(CLEARED_CHART, 'CLEAR')),
    )
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
})
afterEach(() => {
    globalThis.fetch = originalFetch
})

test('기록을 다시 읽지 못해도 이미 받은 램프가 남고 저장할 수 있다', async () => {
    const { queryClient } = open()
    await findUsableCard(CLEARED_CHART, 'EASY')
    respondToRead = failWithServerError
    await act(async () => queryClient.refetchQueries({ queryKey: IIDX_QUERY_KEY.CHECKER.RECORDS(VIEWER_ID) }))

    expect((await screen.findByRole('alert')).textContent).toContain(ko.checker.recordLoadErrorTitle)
    await act(async () => fireEvent.click(await findUsableCard(CLEARED_CHART, 'EASY')))

    const [[, init]] = getSaves('/api/records')
    expect(JSON.parse(String(init?.body))).toEqual({ chartId: CLEARED_CHART.id, lamp: 'CLEAR' })
    expect(new Headers(init?.headers).get(VIEWER_ID_HEADER)).toBe(VIEWER_ID)
})

test('처음부터 기록을 읽지 못하면 막고, 다시 시도하면 풀린다', async () => {
    respondToRead = failWithServerError
    open({ hasRecords: false })
    const retry = await screen.findByRole('button', { name: ko.common.retry })
    expect((await findCard(CLEARED_CHART, 'NO_PLAY')).disabled).toBe(true)

    respondToRead = () => createDataResponse(CHECKER)
    fireEvent.click(retry)
    await findUsableCard(CLEARED_CHART, 'EASY')
    expect(screen.queryByRole('alert')).toBeNull()
})

test('세션 조회가 실패해도 서버가 준 사용자의 램프를 보이고 저장한다', async () => {
    respondToSession = () => Response.json({ code: 'FAILED_TO_GET_SESSION' }, { status: 500 })
    open()
    await act(async () => fireEvent.click(await findUsableCard(CLEARED_CHART, 'EASY')))

    expect(getSaves('/api/records')).toHaveLength(1)
})

test('비로그인은 세션 조회가 실패해도 목록이 보이고 누르면 로그인 창이 열린다', async () => {
    respondToSession = () => Response.json({ code: 'FAILED_TO_GET_SESSION' }, { status: 500 })
    open({ userId: null })
    fireEvent.click(await findUsableCard(CLEARED_CHART, 'NO_PLAY'))

    expect(screen.getByRole('dialog', { name: ko.navigation.signIn })).toBeDefined()
    expect(getSaves('/api/records')).toHaveLength(0)
})

test('누르기로 내려가지 않는 램프는 이유를 알리고 저장하지 않는다', async () => {
    open()
    fireEvent.click(await findUsableCard(LOCKED_CHART, 'FULL_COMBO'))

    expect(showInfo.mock.calls[0]?.[0]).toBe(ko.checker.lampLocked)
    expect(getSaves('/api/records')).toHaveLength(0)
})

test('표시 설정을 다시 읽지 못해도 저장할 수 있다', async () => {
    const { queryClient } = open()
    await findUsableCard(CLEARED_CHART, 'EASY')
    respondToRead = failWithServerError
    await act(async () => queryClient.refetchQueries({ queryKey: IIDX_QUERY_KEY.PREFERENCES.DISPLAY(VIEWER_ID) }))
    fireEvent.click(screen.getByRole('button', { name: ko.navigation.openDisplaySettings }))
    await act(async () => fireEvent.click(screen.getByRole('radio', { name: ko.display.seriesTitle })))

    expect(JSON.parse(String(getSaves('/api/preferences/display')[0]?.[1]?.body))).toEqual({
        ...DEFAULT_DISPLAY_PREFERENCES,
        versionDisplay: 'title',
    })
})

test('다른 메뉴에 다녀와도 거르기와 스크롤 위치가 남는다', async () => {
    const getViewport = () => document.querySelector('[data-slot="checker-workspace"] [data-slot="virtual-scroll-viewport"]')
    const { leave, comeBack } = open()
    await findUsableCard(CLEARED_CHART, 'EASY')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'alp' } })
    getViewport()?.scrollTo({ top: 240 })
    leave()
    expect(getViewport()).toBeNull()
    comeBack()

    expect(screen.getByRole('searchbox')).toHaveProperty('value', 'alp')
    expect(screen.queryByRole('button', { name: /^Beta/ })).toBeNull()
    expect(getViewport()?.scrollTop).toBe(240)
})
