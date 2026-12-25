import { afterEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { AdminOverview } from '@widgets/gumyo/admin-overview/admin-overview.client'

notifyManager.setScheduler(queueMicrotask)

const ADMIN_DASHBOARD = {
    counts: { users: 8, posts: 3, comments: 0, messages: 2, mailAccounts: 1, spotifyAccounts: 1, events: 4, resumes: 2, apiTokens: 5 },
    todo: [
        { kind: 'unresolvedErrors', count: 3 },
        { kind: 'failedMailSyncs', count: 0 },
        { kind: 'aiReauth', count: 1 },
        { kind: 'somethingNew', count: 7 },
    ],
    sessions: { active: 6 },
    drive: { assets: 2, bytes: 2048 },
    weather: { requests24h: 10, failed24h: 1 },
    logs: { events24h: 9, errors24h: 4, unresolved: 5 },
    requestsByHour: [{ hour: new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000).toISOString(), count: 12, errorCount: 2 }],
}
const FULL_ACCESS = { canReadLogs: true, canListUsers: true, canOpenUsers: true }
const NO_ACCESS = { canReadLogs: false, canListUsers: false, canOpenUsers: false }

const renderOverview = (dashboard: unknown, access = FULL_ACCESS) => {
    const calls = stubHub(({ path }) => {
        if (path !== '/api/admin/dashboard')
            return Response.json({ success: true, data: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 0 } })
        return dashboard === undefined ? createErrorResponse(500, 'INTERNAL', 'broken') : createDataResponse(dashboard)
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <AdminOverview {...access} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return calls
}

const readTerms = () => screen.getAllByRole('term').map(({ textContent }) => textContent)

afterEach(() => {
    cleanup()
    mock.restore()
})

test('0 이 아닌 할 일만 목록 링크로 보이고, 관리자의 지표 넷과 나머지 자원을 나눠 보인다', async () => {
    renderOverview(ADMIN_DASHBOARD)

    const attention = await screen.findByRole('list', { name: '먼저 처리할 것' })
    expect(
        within(attention)
            .getAllByRole('link')
            .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
        ['미해결 오류', '/admin/logs?state=unresolved&severityGte=40'],
        ['다시 로그인할 AI 연결', '/admin/ai/providers?status=reauth_required'],
    ])
    expect(readTerms()).toEqual([
        ...['사용자', '유효한 세션', '저장 용량', '24시간 오류'],
        ...['글', '댓글', '메시지', '메일 계정', '일정', '파일', '이력서', 'Spotify 계정', 'API 토큰'],
    ])
})

test('시간별 요청은 표로도 읽는다', async () => {
    renderOverview(ADMIN_DASHBOARD)

    fireEvent.click(await screen.findByRole('radio', { name: '표' }))
    const rows = within(screen.getByRole('table', { name: '시간별 요청' })).getAllByRole('row')
    expect(rows).toHaveLength(25)
    expect(rows[1].textContent).toEndWith('122')
})

test('볼 권한이 없는 목록과 그래프는 자리도 요청도 없다', async () => {
    const calls = renderOverview({ counts: { posts: 3, comments: 1, messages: 0 }, todo: [{ kind: 'scheduledPosts', count: 0 }] }, NO_ACCESS)

    expect(await screen.findByText('처리할 것이 없습니다.')).toBeTruthy()
    expect(readTerms()).toEqual(['글', '댓글', '메시지'])
    expect(screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)).toEqual(['먼저 처리할 것'])
    expect(calls.map(({ path }) => path)).toEqual(['/api/admin/dashboard'])
})

test('집계를 읽지 못해도 최근 목록은 남고 다시 시도할 수 있다', async () => {
    renderOverview(undefined)

    expect(await screen.findByText('현황을 불러오지 못했습니다')).toBeTruthy()
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeTruthy()
    expect(await screen.findByText('오류가 없습니다.')).toBeTruthy()
})
