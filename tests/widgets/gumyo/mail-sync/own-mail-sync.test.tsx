import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/mail/sync',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { OwnMailSync } = await import('@widgets/gumyo/mail-sync/own-mail-sync.client')

notifyManager.setScheduler(queueMicrotask)

const TIME = '2026-12-25T01:00:00.000Z'
const ACCOUNT = {
    id: 3,
    provider: 'naver',
    email: 'box@example.com',
    displayName: null,
    signature: null,
    isActive: true,
    lastSyncAt: TIME,
    lastSyncStatus: 'success',
    createdAt: TIME,
    updatedAt: TIME,
}
const STATUS = {
    accountId: 3,
    lastSyncAt: TIME,
    lastSyncStatus: 'success',
    historicalSync: null,
    latestLog: null,
    errorMessage: null,
    folderId: null,
    lastBatchAt: null,
    hasMore: false,
}
const createFolder = (id: number, name: string, type: string, remoteFolderId = name) => ({
    id,
    accountId: 3,
    remoteFolderId,
    name,
    type,
    messageCount: 0,
    unreadCount: 0,
})
const FOLDERS = [createFolder(5, 'Drafts', 'drafts', '__local_drafts__'), createFolder(6, 'INBOX', 'inbox'), createFolder(7, '업무', 'custom')]
const RESULT = { added: 4, updated: 0, deleted: 0, durationMs: 100, isSkipped: false }

type OpenOptions = {
    account?: Partial<typeof ACCOUNT>
    status?: object
    onSync?: () => Response | Promise<Response>
    onHistory?: () => Response | Promise<Response>
    onFolders?: () => Response
}

const openScreen = async ({ account, status, onSync, onHistory, onFolders }: OpenOptions = {}) => {
    const calls = stubHub(({ path, method }) => {
        if (method === 'POST') return (path.endsWith('historical') ? onHistory?.() : onSync?.()) ?? createDataResponse(RESULT)
        if (path === '/api/mail/accounts') return createDataResponse([{ ...ACCOUNT, ...account }])
        if (path === '/api/mail/sync/status') return createDataResponse([{ ...STATUS, ...status }])
        if (path === '/api/mail/folders?accountId=3') return onFolders?.() ?? createDataResponse(FOLDERS)
        return Response.json({ success: true, data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } })
    })
    render(
        <TooltipProvider>
            <OwnMailSync query={{ page: 1 }} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByRole('list', { name: '계정별 상태' })
    await waitFor(() => expect(calls.some(({ path }) => path === '/api/mail/sync/status')).toBe(true))
    return calls
}

const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('지금 동기화를 누르면 바로 동기화 중이 되고 끝나면 새 메일 수를 알린다', async () => {
    const answer = Promise.withResolvers<Response>()
    const calls = await openScreen({ onSync: () => answer.promise })

    fireEvent.click(getButton('box@example.com 지금 동기화'))
    await waitFor(() => expect(getButton('box@example.com 지금 동기화').getAttribute('aria-busy')).toBe('true'))
    expect(screen.getAllByText('동기화 중').length).toBeGreaterThan(0)
    answer.resolve(createDataResponse(RESULT))

    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('새 메일 4통을 받았습니다.'))
    expect(calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path, body }))).toEqual([
        { path: '/api/mail/sync', body: { accountId: 3 } },
    ])
})

test('한도에 걸리면 남은 시간을 보이고 버튼을 막는다', async () => {
    const calls = await openScreen({
        onSync: () => {
            const { status, body } = createErrorResponse(429, 'RATE_LIMIT_EXCEEDED', 'Too many requests')
            return new Response(body, { status, headers: { 'content-type': 'application/json', 'retry-after': '30' } })
        },
    })

    fireEvent.click(getButton('box@example.com 지금 동기화'))
    await screen.findByText('요청이 많습니다. 30초 뒤 다시 시도하세요.')
    fireEvent.click(getButton('box@example.com 지금 동기화'))
    expect(calls.filter(({ method }) => method === 'POST')).toHaveLength(1)
})

test('지난 메일 받기가 실패하면 이유를 보이고 이어서 받을 수 있다', async () => {
    await openScreen({
        status: { hasMore: true, folderId: 7 },
        onHistory: () => createErrorResponse(502, 'MAIL_PROVIDER_ERROR', 'connection closed'),
    })

    fireEvent.click(await screen.findByRole('button', { name: 'box@example.com 지난 메일 이어서 받기' }))
    expect((await screen.findByRole('alert')).textContent).toBe('메일 서버에서 지난 메일을 받지 못했습니다. connection closed')
    expect(getButton('box@example.com 지난 메일 이어서 받기').getAttribute('aria-disabled')).toBeNull()
})

test('고른 폴더의 지난 메일을 받고 진행 줄에 폴더 이름을 보인다', async () => {
    const answer = Promise.withResolvers<Response>()
    const calls = await openScreen({ onHistory: () => answer.promise })

    await screen.findByRole('option', { name: '업무' })
    const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'box@example.com 지난 메일을 받을 폴더' })
    expect([...select.options].filter(({ hidden }) => !hidden).map(({ text }) => text)).toEqual(['INBOX', '업무'])
    expect(select.value).toBe('6')

    fireEvent.change(select, { target: { value: '7' } })
    fireEvent.click(getButton('box@example.com 지난 메일 가져오기'))
    expect((await screen.findByText('업무 지난 메일을 받는 중입니다.')).className).not.toContain('truncate')
    expect(select.disabled).toBe(true)
    expect(calls.find(({ method }) => method === 'POST')).toMatchObject({ path: '/api/mail/sync/historical', body: { accountId: 3, folderId: 7 } })

    answer.resolve(createDataResponse({ synced: 1, totalEstimate: 1, syncedSoFar: 1, cursor: null, hasMore: false, folderId: 7, sessionId: 1 }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('box@example.com 의 업무 지난 메일을 모두 받았습니다.'))
})

test('받다 멈춘 폴더가 처음에 골라져 있고 그 폴더를 이어받는다', async () => {
    const calls = await openScreen({
        status: { hasMore: true, folderId: 7 },
        onHistory: () => createErrorResponse(502, 'MAIL_PROVIDER_ERROR', 'closed'),
    })

    fireEvent.click(await screen.findByRole('button', { name: 'box@example.com 지난 메일 이어서 받기' }))
    await screen.findByRole('alert')
    expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({ accountId: 3, folderId: 7 })
})

test('폴더 목록을 읽지 못하면 한 번도 받지 않은 것과 다르게 알린다', async () => {
    await openScreen({ onFolders: () => createErrorResponse(500, 'INTERNAL_ERROR', 'failed') })

    const notice = await screen.findByText('폴더 목록을 불러오지 못했습니다. 지난 메일은 받은편지함만 받을 수 있습니다.')
    expect(notice.className).not.toContain('truncate')
})

test('꺼진 계정은 막고 이유를 보인다', async () => {
    await openScreen({ account: { isActive: false } })

    expect(getButton('box@example.com 지금 동기화').disabled).toBe(true)
    expect(getButton('box@example.com 지난 메일 가져오기').disabled).toBe(true)
    expect(screen.getByText('계정을 다시 켜면 동기화할 수 있습니다.')).toBeTruthy()
})
