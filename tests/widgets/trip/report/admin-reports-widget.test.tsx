import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReportPage, ReportView } from '@entities/trip/community/community.type'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createPagination } from '@tests/support/create-pagination'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type HandledReport = { id: string; status: string }

const createReportAction = () => mock<(reportId: string) => Promise<ActionResult<HandledReport>>>()

const actions = {
    banReportedUserAction: createReportAction(),
    dismissReportAction: createReportAction(),
    hideReportTargetAction: createReportAction(),
    reopenReportAction: createReportAction(),
}
const restorePostAction = mock<(postId: string) => Promise<ActionResult<{ id: string }>>>()
const getServerSession = mock()
const prefetchOpenReports = mock()

mock.module('server-only', () => ({}))
mock.module('@entities/trip/report/report.action', () => ({
    ...actions,
    banUserAction: mock(),
    restorePostAction,
    submitReportAction: mock(),
    unbanUserAction: mock(),
}))
mock.module('@entities/trip/auth/session.server', () => ({
    getServerSession,
    requireUser: async () => (await getServerSession()).user,
}))
mock.module('@entities/trip/community/community.prefetch', () => ({ prefetchOpenReports }))
mockNextIntl(ko)

const { showError, showSuccess } = setUpFakeToast()
const { AdminReportsWidget } = await import('@widgets/trip/report/admin-reports-widget')
const { default: AdminReportsPage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/admin/reports/page')

notifyManager.setScheduler(queueMicrotask)

const PAGE_SIZE = 1
const labels = ko.community.admin
const originalFetch = globalThis.fetch

const createReport = (id: string): ReportView => ({
    id,
    kind: 'post',
    targetId: `post-${id}`,
    reason: 'spam',
    memo: `${id} 메모`,
    status: 'open',
    reporter: { id: 'user-2', name: '지연', username: 'jiyeon', image: null },
    targetState: 'visible',
    targetLabel: `${id} 글`,
    targetHref: `/boards/free/post-${id}`,
    createdAt: '2026-09-11T04:05:00.000Z',
})

let reports: ReportView[] = []

const createPage = (requestedPage: number): ReportPage => {
    const page = Math.min(requestedPage, Math.max(reports.length, 1))
    return { data: reports.slice(page - 1, page), pagination: createPagination({ page, limit: PAGE_SIZE, total: reports.length }) }
}

const respondWithPage = async (url: string) =>
    Response.json(createSuccessBody(createPage(Number(new URL(url, 'http://trip.test').searchParams.get('page')))))
const respond = mock(respondWithPage)

const renderWidget = (initialPage = 1) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(TRIP_QUERY_KEY.REPORT.LIST(initialPage), createPage(initialPage))
    render(<AdminReportsWidget initialPage={initialPage} />, { wrapper: createQueryWrapper(queryClient) })
}

const handleReport = async (reportId: string): Promise<ActionResult<HandledReport>> => {
    reports = reports.filter(({ id }) => id !== reportId)
    return { success: true, data: { id: reportId, status: 'hidden' } }
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
    reports = [createReport('first'), createReport('second')]
    respond.mockReset()
    respond.mockImplementation(respondWithPage)
    globalThis.fetch = Object.assign(async (input: RequestInfo | URL) => respond(input instanceof Request ? input.url : String(input)), {
        preconnect: originalFetch.preconnect,
    })
    Object.values(actions).forEach((action) => {
        action.mockReset()
        action.mockImplementation(handleReport)
    })
    restorePostAction.mockReset()
    getServerSession.mockReset()
    prefetchOpenReports.mockReset()
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

describe('AdminReportsWidget', () => {
    test('숨김은 확인한 뒤에만 실행하고 되돌리기를 보인다', async () => {
        renderWidget()
        press(/^숨김/)
        const dialog = screen.getByRole('alertdialog', { name: labels.hideTitle })
        expect(actions.hideReportTargetAction).not.toHaveBeenCalled()

        fireEvent.click(within(dialog).getByRole('button', { name: labels.hide }))
        await screen.findByText('second 글')
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(actions.hideReportTargetAction.mock.calls).toEqual([['first']])

        const { action } = showSuccess.mock.calls[0][1]
        expect(action.label).toBe(labels.undo)
        action.onClick()
        await waitFor(() => expect(actions.reopenReportAction.mock.calls).toEqual([['first']]))
    })

    test('삭제된 글을 복구하면 신고는 남고 다시 숨길 수 있다', async () => {
        reports = [{ ...createReport('first'), targetState: 'deleted', targetLabel: '', targetHref: null }]
        restorePostAction.mockImplementation(async (id) => {
            reports = [createReport('first')]
            return { success: true, data: { id } }
        })
        renderWidget()
        press(/^게시글 복구/)

        expect(await screen.findByText('first 글')).toBeDefined()
        expect(restorePostAction.mock.calls).toEqual([['post-first']])
        expect(showSuccess.mock.calls[0]?.[0]).toBe(ko.community.toast.postRestored)
        expect(screen.getByRole('button', { name: /^숨김/ })).toBeDefined()
        expect(screen.queryByRole('button', { name: /^게시글 복구/ })).toBeNull()
    })

    test('이용 정지가 실패하면 확인 창과 신고가 남는다', async () => {
        actions.banReportedUserAction.mockImplementation(async () => createActionFailure(new ApiError('FORBIDDEN')))
        renderWidget()
        fireEvent.keyDown(screen.getByRole('button', { name: /^신고 처리/ }), { key: 'Enter' })
        fireEvent.click(screen.getByRole('menuitem', { name: labels.suspend }))
        const dialog = screen.getByRole('alertdialog', { name: labels.suspendTitle })
        expect(within(dialog).getByText('글: first 글')).toBeDefined()
        expect(actions.banReportedUserAction).not.toHaveBeenCalled()

        fireEvent.click(within(dialog).getByRole('button', { name: labels.suspend }))
        await waitFor(() => expect(showError).toHaveBeenCalledWith(ko.error.forbidden))
        expect(actions.banReportedUserAction.mock.calls).toEqual([['first']])
        expect(screen.getByRole('alertdialog')).toBeDefined()
        expect(screen.getByText('first 글')).toBeDefined()
    })

    test('마지막 쪽을 비우면 앞쪽의 신고를 보인다', async () => {
        renderWidget(2)
        press(/^기각/)

        await screen.findByText('first 글')
        expect(actions.dismissReportAction.mock.calls).toEqual([['second']])
        expect(screen.queryByRole('navigation', { name: PAGE_NAV_TEXT.ko.nav })).toBeNull()
    })

    test('다음 쪽을 불러온다', async () => {
        renderWidget()
        press(PAGE_NAV_TEXT.ko.next)

        expect(await screen.findByText('second 글')).toBeDefined()
    })

    test('행을 누르면 메모 전체와 글로 가는 링크를 보인다', () => {
        renderWidget()
        press('글 스팸 first 글')
        const sheet = screen.getByRole('dialog', { name: labels.detail })

        expect(within(sheet).getByText('first 메모')).toBeDefined()
        expect(within(sheet).getByRole('link', { name: labels.openTarget }).getAttribute('href')).toBe('/boards/free/post-first')
    })

    test('처리한 신고를 나중에도 되돌린다', async () => {
        const hidden = {
            ...createReport('hidden'),
            status: 'hidden',
            targetState: 'deleted',
            targetHref: null,
            handledAt: '2026-09-12T00:00:00.000Z',
        }
        let handled = [hidden]
        respond.mockImplementation(async (url) => {
            const isHandled = new URL(url, 'http://trip.test').searchParams.get('status') === 'handled'
            const data = isHandled ? handled : reports
            return Response.json(createSuccessBody({ data, pagination: createPagination({ page: 1, limit: PAGE_SIZE, total: data.length }) }))
        })
        actions.reopenReportAction.mockImplementation(async (id) => {
            handled = []
            return { success: true, data: { id, status: 'open' } }
        })
        renderWidget()
        fireEvent.click(screen.getByRole('radio', { name: labels.views.handled }))

        expect(await screen.findByText('hidden 글')).toBeDefined()
        expect(screen.getByText(labels.statuses.hidden)).toBeDefined()
        press(`${labels.undo}: hidden 글`)
        expect(await screen.findByText(labels.emptyHandled)).toBeDefined()
        expect(actions.reopenReportAction.mock.calls).toEqual([['hidden']])
        expect(showSuccess.mock.calls.at(-1)?.[0]).toBe(ko.community.toast.reportReopened)
    })

    test('신고 없이 지운 글을 나중에도 되돌린다', async () => {
        const post = { id: 'post-9', title: '지운 글', excerpt: '본문', boardKey: 'free', removedAt: '2026-09-12T00:00:00.000Z' }
        let removed = [{ ...post, author: createReport('first').reporter }]
        respond.mockImplementation(async (url) => {
            const data = url.includes('/api/admin/posts/removed') ? removed : reports
            return Response.json(createSuccessBody({ data, pagination: createPagination({ page: 1, limit: PAGE_SIZE, total: data.length }) }))
        })
        restorePostAction.mockImplementation(async (id) => {
            removed = []
            return { success: true, data: { id } }
        })
        renderWidget()
        fireEvent.click(screen.getByRole('radio', { name: labels.views.removed }))
        expect(await screen.findByText('지운 글', { selector: 'span' })).toBeDefined()

        press(`${labels.undo}: 지운 글`)
        expect(await screen.findByText(labels.emptyRemoved)).toBeDefined()
        expect(restorePostAction.mock.calls).toEqual([['post-9']])
    })

    test('신고가 없으면 빈 안내를 보인다', () => {
        reports = []
        renderWidget()

        expect(screen.getByText(labels.empty)).toBeDefined()
    })

    test('다음 쪽을 읽지 못하면 다시 시도할 수 있다', async () => {
        respond.mockImplementationOnce(async () => new Response(null, { status: 500 }))
        renderWidget()
        press(PAGE_NAV_TEXT.ko.next)
        expect(await screen.findByText(labels.error)).toBeDefined()

        press(labels.retry)
        expect(await screen.findByText('second 글')).toBeDefined()
    })
})

describe('신고 관리 page', () => {
    const pageProps = { params: Promise.resolve({ locale: 'ko' }), searchParams: Promise.resolve({ page: '2' }) }

    test('관리자가 아니면 404 이고 신고를 읽지 않는다', async () => {
        getServerSession.mockImplementation(async () => ({ user: { role: 'user' } }))

        await expect(AdminReportsPage(pageProps)).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
        expect(prefetchOpenReports).not.toHaveBeenCalled()
        expect((await generateMetadata()).title).toBe(ko.metadata.notFound.title)
    })

    test('관리자에게는 주소의 쪽을 읽어 보인다', async () => {
        getServerSession.mockImplementation(async () => ({ user: { role: 'admin' } }))
        await AdminReportsPage(pageProps)

        expect(prefetchOpenReports.mock.calls[0][1]).toBe(2)
        expect((await generateMetadata()).title).toBe(ko.metadata.adminReports.title)
    })
})
