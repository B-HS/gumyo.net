import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import type { ReportListItem } from '@entities/trender/report/report.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const readSession = mock<() => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(readSession) }))

const { ReportList } = await import('@widgets/trender/report-list/report-list')

notifyManager.setScheduler(queueMicrotask)

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const EMPTY_TITLE = '조건에 맞는 리포트가 없습니다'

const createReport = (id: number): ReportListItem => ({
    id,
    kind: 'daily',
    vendor: null,
    title: `리포트 ${id}`,
    periodStart: '2026-11-02',
    periodEnd: '2026-11-02',
})

const renderList = (reports: ReportListItem[]) =>
    render(<ReportList reports={reports} lang='ja' emptyTitle={EMPTY_TITLE} />, { wrapper: createQueryWrapper(new QueryClient()) })

beforeEach(() => {
    readSession.mockReset()
})

afterEach(() => {
    mock.restore()
})

describe('리포트 목록', () => {
    test('로그인하면 요청 하나로 모든 행의 북마크를 받는다', async () => {
        readSession.mockImplementation(async () => Response.json({ user: USER }))
        const calls = stubHub(() => createDataResponse({ viewedArticleIds: [], bookmarkedArticleIds: [], bookmarkedReportIds: [2] }))
        renderList([createReport(1), createReport(2)])

        await waitFor(() =>
            expect(screen.getAllByRole('button').map((button) => [button.getAttribute('aria-label'), button.getAttribute('aria-pressed')])).toEqual([
                ['리포트 1 북마크', 'false'],
                ['리포트 2 북마크', 'true'],
            ]),
        )
        expect(calls).toHaveLength(1)
        expect(screen.getByRole('list', { name: '리포트' }).closest('[lang]')?.getAttribute('lang')).toBe('ja')
    })

    test('비로그인이면 버튼이 없고 hub 를 부르지 않는다', async () => {
        readSession.mockImplementation(async () => Response.json(null))
        const calls = stubHub(() => createDataResponse(null))
        renderList([createReport(1)])
        await waitFor(() => expect(readSession).toHaveBeenCalled())

        expect(screen.queryByRole('button')).toBeNull()
        expect(calls).toEqual([])
    })

    test('리포트가 없으면 목록 대신 안내를 보인다', () => {
        readSession.mockImplementation(async () => Response.json(null))
        renderList([])

        expect(screen.getByText(EMPTY_TITLE)).toBeDefined()
        expect(screen.queryByRole('list')).toBeNull()
    })
})
