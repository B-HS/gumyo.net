import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const router = { push: mock(), replace: mock(), refresh: mock() }
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

const { showSuccess } = setUpFakeToast()
const { AdminMailAccountDetail } = await import('@widgets/gumyo/mail-account-detail/admin-mail-account-detail.client')

notifyManager.setScheduler(queueMicrotask)

const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const PATH = '/api/mail/admin/accounts/7'
const ACCOUNT = {
    id: 7,
    userId: 'user-2',
    userEmail: 'member@example.com',
    provider: 'naver',
    email: 'mailbox@example.com',
    isActive: true,
    lastSyncAt: TIMESTAMP,
    lastSyncStatus: 'success',
    lastError: null as string | null,
    folderCount: 1,
    messageCount: 1234,
    createdAt: TIMESTAMP,
}
const FOLDER = { id: 1, name: '받은 편지함', type: 'inbox', messageCount: 1234, unreadCount: 5, lastReceivedAt: TIMESTAMP }
const OWNER = { accountId: 7, accountEmail: ACCOUNT.email, userId: ACCOUNT.userId, userEmail: ACCOUNT.userEmail }
const LOG = {
    ...OWNER,
    id: 1,
    folderId: null,
    folderName: null,
    syncType: 'incremental',
    status: 'success',
    messagesAdded: 3,
    messagesUpdated: 0,
    messagesDeleted: 0,
    durationMs: 100,
    errorMessage: null,
    startedAt: TIMESTAMP,
    completedAt: TIMESTAMP,
    createdAt: TIMESTAMP,
}
const SESSION = {
    ...OWNER,
    id: 1,
    folderId: 1,
    folderName: '보관함',
    syncType: 'historical',
    status: 'paused',
    isStalled: true,
    syncedCount: 250,
    totalEstimate: 1000,
    startedAt: TIMESTAMP,
    lastBatchAt: TIMESTAMP,
    completedAt: null,
}

const createPage = (data: unknown[]) => Response.json({ success: true, data, pagination: { page: 1, limit: 20, total: data.length, totalPages: 1 } })

const renderScreen = ({ account = {}, listSearch = '', canWrite = true, canOpenUsers = true, isGone = false } = {}) => {
    const current = { ...ACCOUNT, ...account }
    const calls = stubHub(({ method, path, body }) => {
        if (isGone && path === PATH) return createErrorResponse(404, 'MAIL_ACCOUNT_NOT_FOUND', 'Not found')
        if (method === 'PATCH') {
            Object.assign(current, body)
            return createDataResponse({ id: 7, isActive: current.isActive })
        }
        if (method === 'POST') return createDataResponse({ accountId: 7, state: 'already-running' })
        if (path === PATH) return createDataResponse({ ...current, folders: [FOLDER] })
        if (path.startsWith('/api/mail/admin/sync-logs')) return createPage([LOG])
        if (path.startsWith('/api/mail/admin/sync-sessions')) return createPage([SESSION])
        return createPage([{ ...ACCOUNT, id: 8 }, ACCOUNT, { ...ACCOUNT, id: 6 }])
    })
    render(
        <TooltipProvider>
            <AdminMailAccountDetail accountId={7} listSearch={listSearch} canWrite={canWrite} canOpenUsers={canOpenUsers} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const listChanges = (calls: ReturnType<typeof stubHub>) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body }))

beforeEach(() => {
    mock.restore()
})
afterEach(cleanup)

test('폴더, 기록, 지난 메일의 진행률을 그 계정 것만 읽어 보인다', async () => {
    const calls = renderScreen({ listSearch: 'provider=naver' })

    expect(await screen.findByRole('heading', { level: 1, name: ACCOUNT.email })).toBeTruthy()
    expect(screen.getByText('1,234통')).toBeTruthy()
    expect(screen.getByText('받은 편지함')).toBeTruthy()
    expect(await screen.findByText('새 메일 · 모든 폴더')).toBeTruthy()
    expect(await screen.findByRole('progressbar', { name: '보관함 진행률' })).toBeTruthy()
    expect(screen.getByText('25%')).toBeTruthy()
    expect(screen.getByText('30분 넘게 멈춤')).toBeTruthy()
    expect(screen.getByRole('link', { name: '동기화 기록 보기' }).getAttribute('href')).toBe('/admin/mail/sync?accountId=7')
    expect((await screen.findByRole('link', { name: '이전 항목' })).getAttribute('href')).toBe('/admin/mail/accounts/8?list=provider%3Dnaver')
    expect(screen.getByRole('link', { name: '메일 계정 목록' }).getAttribute('href')).toBe('/admin/mail/accounts?provider=naver')
    const records = calls.filter(({ path }) => path.includes('/sync-'))
    expect(records).toHaveLength(2)
    expect(records.every(({ path }) => path.includes('accountId=7'))).toBe(true)
})

test('사용 중지는 물은 뒤에만 보내고, 끝나면 재개와 막힌 동기화를 보인다', async () => {
    const calls = renderScreen()

    fireEvent.click(await screen.findByRole('button', { name: '사용 중지' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/본인이 다시 켤 수 있습니다/)).toBeTruthy()
    expect(listChanges(calls)).toEqual([])

    fireEvent.click(within(dialog).getByRole('button', { name: '사용 중지' }))
    const resume = await screen.findByRole('button', { name: '재개' })
    expect(listChanges(calls)).toEqual([{ method: 'PATCH', path: PATH, body: { isActive: false } }])
    expect(screen.getByRole('button', { name: '시작' })).toHaveProperty('disabled', true)

    fireEvent.click(resume)
    await waitFor(() => expect(listChanges(calls)).toHaveLength(2))
    expect(listChanges(calls)[1]?.body).toEqual({ isActive: true })
})

test('지금 동기화는 바로 요청하고 이미 도는 중이면 그렇게 알린다', async () => {
    const calls = renderScreen()

    fireEvent.click(await screen.findByRole('button', { name: '시작' }))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('이미 동기화 중입니다.'))
    expect(listChanges(calls)).toEqual([{ method: 'POST', path: `${PATH}/sync`, body: undefined }])
})

test('실패한 이유의 전체 문장을 보인다', async () => {
    renderScreen({ account: { lastSyncStatus: 'error', lastError: 'Authentication failed' } })

    expect(await screen.findByText('마지막 동기화에 실패했습니다')).toBeTruthy()
    expect(screen.getByText('Authentication failed')).toBeTruthy()
})

test('권한이 없으면 바꾸는 버튼과 사용자 링크가 없다', async () => {
    renderScreen({ canWrite: false, canOpenUsers: false })

    expect(await screen.findByText(ACCOUNT.userEmail)).toBeTruthy()
    for (const name of ['시작', '사용 중지']) expect(screen.queryByRole('button', { name })).toBeNull()
    expect(screen.queryByRole('link', { name: ACCOUNT.userEmail })).toBeNull()
})

test('없는 계정은 안내와 온 목록의 링크를 보인다', async () => {
    renderScreen({ isGone: true, listSearch: 'q=kim' })

    expect(await screen.findByRole('heading', { level: 1, name: '메일 계정을 찾을 수 없습니다' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '목록으로' }).getAttribute('href')).toBe('/admin/mail/accounts?q=kim')
})
