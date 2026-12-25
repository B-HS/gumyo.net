import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/mail/sync',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseAdminMailSyncQuery } = await import('@widgets/gumyo/mail-sync/mail-sync-query')
const { AdminMailSync } = await import('@widgets/gumyo/mail-sync/admin-mail-sync.client')

notifyManager.setScheduler(queueMicrotask)

const TIME = '2026-12-25T01:00:00.000Z'
const OWNER = { accountId: 3, accountEmail: 'box@example.com', userId: 'u1', userEmail: 'kim@example.com', folderId: null, folderName: null }
const LOG = {
    ...OWNER,
    id: 1,
    syncType: 'incremental',
    status: 'error',
    messagesAdded: 12,
    messagesUpdated: 0,
    messagesDeleted: 0,
    durationMs: 900,
    errorMessage: 'refused',
    startedAt: TIME,
    completedAt: TIME,
    createdAt: TIME,
}
const SESSION = {
    ...OWNER,
    id: 1,
    syncType: 'historical',
    status: 'paused',
    isStalled: true,
    syncedCount: 50,
    totalEstimate: 200 as number | null,
    startedAt: TIME,
    lastBatchAt: TIME,
    completedAt: null,
}
const ACCOUNT = {
    id: 3,
    userId: 'u1',
    userEmail: 'kim@example.com',
    provider: 'naver',
    email: 'box@example.com',
    isActive: true,
    lastSyncAt: null,
    lastSyncStatus: null,
    lastError: null,
    folderCount: 0,
    messageCount: 0,
    createdAt: TIME,
}

const createPage = (rows: readonly unknown[]) =>
    Response.json({ success: true, data: rows, pagination: { page: 1, limit: 20, total: rows.length, totalPages: rows.length === 0 ? 0 : 1 } })

const openScreen = (search = '', { logs = [LOG], sessions = [SESSION] }: { logs?: unknown[]; sessions?: unknown[] } = {}) => {
    const calls = stubHub(({ path }) => {
        if (path.startsWith('/api/mail/admin/accounts/')) return createDataResponse({ ...ACCOUNT, folders: [] })
        if (path.startsWith('/api/mail/admin/accounts')) return createPage([ACCOUNT])
        return createPage(path.includes('sync-sessions') ? sessions : logs)
    })
    render(
        <TooltipProvider>
            <AdminMailSync address={parseAdminMailSyncQuery(search)} canListUsers canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('조건을 hub 로 보내고 결과가 없어도 계정의 이메일을 보인다', async () => {
    const calls = openScreen('status=error&syncType=incremental&accountId=3&from=2026-12-25', { logs: [] })

    await screen.findByText('계정: box@example.com')
    const path = calls.find((call) => call.path.includes('sync-logs'))?.path ?? ''
    const params = new URL(path, 'http://hub').searchParams
    expect(Object.fromEntries(params)).toMatchObject({ status: 'error', syncType: 'incremental', accountId: '3', from: '2026-12-25T00:00:00+09:00' })
    expect(params.has('view')).toBe(false)
    expect(calls.some((call) => call.path.includes('sync-sessions'))).toBe(false)
})

test('보기를 바꾸면 그 보기에 없는 조건을 빼고, 초기화는 보기를 남긴다', async () => {
    openScreen('view=sessions&status=success&userId=u1')

    await screen.findByText('30분 넘게 멈춤')
    expect(screen.queryByText(/^상태:/)).toBeNull()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
    expect(screen.getByRole('link', { name: '기록' }).getAttribute('href')).toBe('/admin/mail/sync?userId=u1')
    expect(screen.getByRole('link', { name: '초기화' }).getAttribute('href')).toBe('/admin/mail/sync?view=sessions')
})

test('조건이 없는 지난 메일 보기는 빈 화면이고, 예상 수가 없으면 막대가 없다', async () => {
    openScreen('view=sessions', { sessions: [] })
    await screen.findByText('지난 메일을 받은 기록이 없습니다')
    cleanup()

    openScreen('view=sessions', { sessions: [{ ...SESSION, totalEstimate: null }] })
    await screen.findByText('30분 넘게 멈춤')
    expect(screen.queryByRole('progressbar')).toBeNull()
})

test('사용자를 고른 때는 그 사용자의 계정만 찾는다', async () => {
    const calls = openScreen('userId=u1')
    await screen.findByText('box@example.com')

    fireEvent.click(screen.getByRole('combobox', { name: '계정' }))
    await waitFor(() => expect(calls.some(({ path }) => path === '/api/mail/admin/accounts?userId=u1&limit=20')).toBe(true))
})
