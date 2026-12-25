import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const router = { push: mock(), replace: mock(), refresh: mock() }
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

const { showSuccess } = setUpFakeToast()
const { OwnMailAccountDetail } = await import('@widgets/gumyo/mail-account-detail/own-mail-account-detail.client')

notifyManager.setScheduler(queueMicrotask)

const TIMESTAMP = '2026-01-01T00:00:00.000Z'
const PATH = '/api/mail/accounts/7'
const ACCOUNT = {
    id: 7,
    provider: 'naver',
    email: 'mailbox@example.com',
    displayName: '업무',
    signature: '감사합니다.',
    isActive: true,
    lastSyncAt: TIMESTAMP,
    lastSyncStatus: 'success',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}
const CONNECTION = {
    username: 'mailbox@example.com',
    hasPassword: true,
    imapHost: 'imap.example.com',
    imapPort: 993,
    imapTls: true,
    smtpHost: 'smtp.example.com',
    smtpPort: 587,
    smtpTls: true,
}
const STATUS = {
    accountId: 7,
    lastSyncAt: TIMESTAMP,
    lastSyncStatus: 'success',
    historicalSync: null,
    latestLog: null,
    errorMessage: null,
    folderId: null,
    lastBatchAt: null,
    hasMore: false,
}
const FOLDERS = [1200, 34].map((messageCount, index) => ({
    id: index + 1,
    accountId: 7,
    remoteFolderId: `folder-${index + 1}`,
    name: `폴더 ${index + 1}`,
    type: 'inbox',
    messageCount,
    unreadCount: 0,
}))
const EMPTY_PAGE = { success: true, data: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 0 } }

type ScreenOptions = { account?: object; connection?: object | null; status?: object; respond?: (call: HubCall) => Response | undefined }

const renderScreen = ({ account = {}, connection = CONNECTION, status = {}, respond = () => undefined }: ScreenOptions = {}) => {
    const current = { ...ACCOUNT, ...account }
    const calls = stubHub((call) => {
        const answer = respond(call)
        if (answer) return answer
        const { method, path, body } = call
        if (method === 'PATCH') {
            Object.assign(current, body)
            return createDataResponse({ updated: true })
        }
        if (method === 'DELETE') return createDataResponse({ deleted: true })
        if (path === PATH) return createDataResponse({ ...current, connection })
        if (path.startsWith('/api/mail/folders')) return createDataResponse(FOLDERS)
        if (path.startsWith('/api/mail/sync/status')) return createDataResponse({ ...STATUS, ...status })
        if (path.startsWith('/api/mail/sync/logs')) return Response.json(EMPTY_PAGE)
        return createDataResponse([{ ...ACCOUNT, id: 9 }, ACCOUNT, { ...ACCOUNT, id: 3 }])
    })
    render(
        <TooltipProvider>
            <OwnMailAccountDetail accountId={7} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const listChanges = (calls: readonly HubCall[]) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body }))
const chooseFromMenu = async (name: string) => {
    fireEvent.pointerDown(await screen.findByRole('button', { name: '더보기' }), { button: 0, ctrlKey: false })
    fireEvent.click(await screen.findByRole('menuitem', { name }))
}

beforeEach(() => {
    mock.restore()
    router.replace.mockClear()
})
afterEach(cleanup)

test('메일 수, 연결 정보, 내 목록 순서의 이웃과 기록 화면의 링크를 보인다', async () => {
    const calls = renderScreen()

    expect(await screen.findByRole('heading', { level: 1, name: ACCOUNT.email })).toBeTruthy()
    expect(await screen.findByText('1,234통')).toBeTruthy()
    expect(screen.getByText('저장됨')).toBeTruthy()
    expect(screen.getByText('imap.example.com:993')).toBeTruthy()
    expect((await screen.findByRole('link', { name: '이전 항목' })).getAttribute('href')).toStartWith('/manage/mail/accounts/9')
    expect(screen.getByRole('link', { name: '다음 항목' }).getAttribute('href')).toStartWith('/manage/mail/accounts/3')
    expect(screen.getByRole('link', { name: '동기화 기록 보기' }).getAttribute('href')).toBe('/manage/mail/sync?accountId=7')
    expect(calls.some(({ path }) => path.includes('/admin/'))).toBe(false)
})

test('이름을 비우면 null 만 보내고, 저장한 뒤 빈 칸으로 남는다', async () => {
    const calls = renderScreen()
    const name = await screen.findByLabelText<HTMLInputElement>('이름')
    expect(name.value).toBe('업무')

    fireEvent.change(name, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))

    expect(await screen.findByText(/^저장됨 /)).toBeTruthy()
    expect(listChanges(calls)).toEqual([{ method: 'PATCH', path: PATH, body: { displayName: null } }])
    expect(name.value).toBe('')
})

test('계정을 끄면 바뀐 값만 저장하고 동기화를 막는다', async () => {
    const calls = renderScreen()

    fireEvent.click(await screen.findByRole('switch', { name: '계정 사용' }))
    fireEvent.click(screen.getByRole('button', { name: '저장' }))

    expect(await screen.findByText('사용 중지된 계정입니다.')).toBeTruthy()
    expect(listChanges(calls)).toEqual([{ method: 'PATCH', path: PATH, body: { isActive: false } }])
    expect(screen.getByRole('button', { name: '시작' })).toHaveProperty('disabled', true)
})

test('저장하지 못하면 입력을 남기고 이유를 보인다. 한도를 넘긴 서명은 보내지 않는다', async () => {
    const calls = renderScreen({ respond: ({ method }) => (method === 'PATCH' ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : undefined) })
    const signature = await screen.findByLabelText<HTMLTextAreaElement>('서명')

    fireEvent.change(signature, { target: { value: 'a'.repeat(10_001) } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    expect(await screen.findByText('서명은 10,000자까지 쓸 수 있습니다.')).toBeTruthy()
    expect(listChanges(calls)).toEqual([])

    fireEvent.change(signature, { target: { value: '새 서명' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    expect(await screen.findByText('저장 실패')).toBeTruthy()
    expect(signature.value).toBe('새 서명')
})

test('지금 동기화가 끝나면 새 메일 수를 알리고 폴더를 다시 읽는다', async () => {
    const calls = renderScreen({
        respond: ({ method }) =>
            method === 'POST' ? createDataResponse({ added: 3, updated: 0, deleted: 0, durationMs: 10, isSkipped: false }) : undefined,
    })
    const countFolderReads = () => calls.filter(({ path }) => path.startsWith('/api/mail/folders')).length

    const start = await screen.findByRole('button', { name: '시작' })
    const readsBefore = countFolderReads()
    fireEvent.click(start)
    expect(await screen.findByRole('button', { name: '동기화 중' })).toBeTruthy()
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('새 메일 3통을 받았습니다.'))
    expect(listChanges(calls)).toEqual([{ method: 'POST', path: '/api/mail/sync', body: { accountId: 7 } }])
    await waitFor(() => expect(countFolderReads()).toBeGreaterThan(readsBefore))
})

test('다른 곳에서 시작한 동기화를 보이고, 끝나면 폴더와 기록을 다시 읽는다', async () => {
    const status = { lastSyncStatus: 'running' }
    const calls = renderScreen({ status })
    const listReads = () => ['/api/mail/folders', '/api/mail/sync/logs'].map((start) => calls.filter(({ path }) => path.startsWith(start)).length)

    expect(await screen.findByText('동기화 중입니다.')).toBeTruthy()
    expect(listReads()).toEqual([1, 1])
    status.lastSyncStatus = 'success'
    await waitFor(() => expect(screen.queryByText('동기화 중입니다.') === null).toBe(true), { timeout: 7000 })
    await waitFor(() => expect(listReads()).toEqual([2, 2]))
}, 10_000)

test('요청 한도에 걸리면 남은 시간을 보이고 동기화를 막는다', async () => {
    renderScreen({
        respond: ({ method }) =>
            method === 'POST'
                ? Response.json(
                      { success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'limit' } },
                      { status: 429, headers: { 'Retry-After': '30' } },
                  )
                : undefined,
    })

    fireEvent.click(await screen.findByRole('button', { name: '시작' }))
    expect(await screen.findByText('30초 뒤 다시 시도하세요.')).toBeTruthy()
    expect(screen.getByRole('button', { name: '시작' })).toHaveProperty('disabled', true)
})

test('연결 확인의 결과는 화면에 남고, 마지막 실패의 이유를 보인다', async () => {
    renderScreen({
        status: { lastSyncStatus: 'error', errorMessage: 'Authentication failed' },
        respond: ({ method }) =>
            method === 'POST'
                ? createDataResponse({ success: false, error: 'x', imap: { success: true }, smtp: { success: false, error: 'login failed' } })
                : undefined,
    })

    expect(await screen.findByText('Authentication failed')).toBeTruthy()
    await chooseFromMenu('연결 확인')
    expect(await screen.findByText('login failed')).toBeTruthy()
})

test('Gmail 은 연결 정보 대신 다시 연결만 있고 이 화면으로 돌아온다', async () => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => undefined)
    renderScreen({ account: { provider: 'gmail' }, connection: null })

    await chooseFromMenu('다시 연결')
    const url = new URL(String(assign.mock.lastCall?.[0]))
    expect(url.pathname).toBe('/api/mail/accounts/connect/google')
    expect(url.searchParams.get('redirect')).toBe(`${window.location.origin}/manage/mail/accounts/7`)
    expect(screen.queryByText('받는 서버')).toBeNull()
})

test('삭제는 메일 수를 알리고 물은 뒤에만 보내며, 끝나면 목록으로 간다', async () => {
    const calls = renderScreen()
    await screen.findByText('1,234통')

    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(
        within(dialog).getByText(/받아 둔 메일 1,234통과 쓰던 임시 보관 메일이 함께 지워지고.*임시 보관 메일은 메일 서버에 원본이 없습니다/),
    ).toBeTruthy()
    expect(within(dialog).getByText(/mailbox@example.com/)).toBeTruthy()
    expect(listChanges(calls)).toEqual([])

    fireEvent.click(within(dialog).getByRole('button', { name: '삭제' }))
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/manage/mail/accounts'))
    expect(listChanges(calls)).toEqual([{ method: 'DELETE', path: PATH, body: undefined }])
})

test('삭제할 메일 수에 쓰던 임시 보관 메일을 넣지 않고 긴 폴더 이름은 줄을 바꾼다', async () => {
    const drafts = { ...FOLDERS[0], id: 3, remoteFolderId: '__local_drafts__', name: '임시보관함', type: 'drafts', messageCount: 5 }
    renderScreen({ respond: ({ path }) => (path.startsWith('/api/mail/folders') ? createDataResponse([...FOLDERS, drafts]) : undefined) })
    expect((await screen.findByText('임시보관함')).className).not.toContain('truncate')

    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    expect(within(await screen.findByRole('alertdialog')).getByText(/받아 둔 메일 1,234통과/)).toBeTruthy()
})

test('삭제하지 못하면 창과 화면이 남는다', async () => {
    renderScreen({ respond: ({ method }) => (method === 'DELETE' ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : undefined) })

    fireEvent.click(await screen.findByRole('button', { name: '삭제' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '삭제' }))
    await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' }).getAttribute('aria-busy')).toBeNull())
    expect(router.replace).not.toHaveBeenCalled()
})

test('없는 계정과 남의 계정은 안내를 보인다', async () => {
    renderScreen({ respond: () => createErrorResponse(404, 'MAIL_ACCOUNT_NOT_FOUND', 'Not found') })

    expect(await screen.findByRole('heading', { level: 1, name: '메일 계정을 찾을 수 없습니다' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '목록으로' }).getAttribute('href')).toBe('/manage/mail/accounts')
})
