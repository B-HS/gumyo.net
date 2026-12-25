import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/mail/accounts',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { adminMailAccountListSchema } = await import('@widgets/gumyo/mail-account-list/admin-mail-account-list-query')
const { AdminMailAccountList } = await import('@widgets/gumyo/mail-account-list/admin-mail-account-list.client')

const TIME = '2026-12-25T01:00:00.000Z'
const WORKING = {
    id: 1,
    userId: 'user-1',
    userEmail: 'member@example.com',
    provider: 'naver',
    email: 'working@example.com',
    isActive: true,
    lastSyncAt: TIME,
    lastSyncStatus: 'success',
    lastError: null,
    folderCount: 3,
    messageCount: 1234,
    createdAt: TIME,
}
const FAILED = { ...WORKING, id: 2, email: 'failed@example.com', lastSyncStatus: 'error', lastError: 'connection refused' }
const PAUSED = { ...FAILED, id: 3, email: 'paused@example.com', isActive: false }
const PERMISSIONS = { canWrite: true, canListUsers: false, canOpenUsers: false }

const respond = ({ method, path }: HubCall) => {
    const id = Number(path.split('/')[5])
    if (method === 'PATCH') return createDataResponse({ id, isActive: id !== WORKING.id })
    if (method === 'POST') return createDataResponse({ accountId: id, state: id === WORKING.id ? 'started' : 'already-running' })

    const data = [WORKING, FAILED, PAUSED]
    return Response.json({ success: true, data, pagination: { page: 1, limit: 20, total: data.length, totalPages: 1 } })
}

const openList = async (search = '', permissions = PERMISSIONS, answer: Parameters<typeof stubHub>[0] = respond) => {
    const calls = stubHub(answer)
    render(
        <TooltipProvider>
            <AdminMailAccountList query={parseListQuery(adminMailAccountListSchema, search)} {...permissions} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(WORKING.email)
    return calls
}

const openMenu = async (email: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: `${email} 메뉴` }), { key: 'Enter' })
    return screen.findByRole('menu')
}

const choose = async (email: string, name: string) => fireEvent.click(within(await openMenu(email)).getByRole('menuitem', { name }))

const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

const getChanges = (calls: HubCall[]) => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

const countReads = (calls: HubCall[]) => calls.filter(({ method }) => method === 'GET').length

afterEach(() => mock.restore())

test('주소의 조건으로 읽고, 상세 주소에 목록의 조건을 싣고, 실패한 이유를 보인다', async () => {
    const calls = await openList('q=example&provider=naver&isActive=false&lastSyncStatus=error&userId=user-1&page=x')

    expect(calls.map(({ path }) => path)).toEqual([
        '/api/mail/admin/accounts?q=example&provider=naver&isActive=false&lastSyncStatus=error&userId=user-1&page=1',
    ])
    expect(['검색어', '제공자', '사용 여부', '동기화', '사용자'].every((name) => screen.getByRole('link', { name: `${name} 조건 빼기` }))).toBe(true)

    const href = screen.getByRole('link', { name: FAILED.email }).getAttribute('href') ?? ''
    const { pathname, searchParams } = new URL(href, 'http://gumyo.localhost')
    expect(pathname).toBe('/admin/mail/accounts/2')
    expect(searchParams.get('list')).toBe('q=example&provider=naver&isActive=false&lastSyncStatus=error&userId=user-1')
    expect(within(screen.getByRole('row', { name: /failed@example\.com/ })).getByText('connection refused')).toBeTruthy()
    expect(within(screen.getByRole('row', { name: /paused@example\.com/ })).getByText('사용 중지')).toBeTruthy()
})

test('사용 중지는 멈추는 것을 알린 뒤에만, 뒤집기가 아니라 원하는 값으로 보낸다', async () => {
    const calls = await openList()

    await choose(WORKING.email, '사용 중지')
    expect(screen.getByRole('alertdialog').textContent).toContain('동기화와 발송이 멈춥니다. 본인이 다시 켤 수 있습니다.')
    press('취소')
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('working@example.com 메뉴'))
    expect(getChanges(calls)).toEqual([])

    await choose(WORKING.email, '사용 중지')
    press('사용 중지')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getChanges(calls)).toEqual([['PATCH', '/api/mail/admin/accounts/1', { isActive: false }]])
})

test('꺼진 계정의 동기화는 막고 이유를 보이며, 재개는 바로 보낸다', async () => {
    const calls = await openList()

    const menu = await openMenu(PAUSED.email)
    expect(menu.textContent).toContain('사용이 중지된 계정은 동기화할 수 없습니다.')
    const sync = within(menu).getByRole('menuitem', { name: '지금 동기화' })
    expect(sync.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(sync)
    expect(getChanges(calls)).toEqual([])

    fireEvent.click(within(menu).getByRole('menuitem', { name: '재개' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('메일 계정을 다시 켰습니다.'))
    expect(getChanges(calls)).toEqual([['PATCH', '/api/mail/admin/accounts/3', { isActive: true }]])
})

test('동기화를 시작한 것과 이미 도는 것을 나눠 알리고, 요청 중에는 그 행만 잠근다', async () => {
    const sync = Promise.withResolvers<void>()
    const calls = await openList('', PERMISSIONS, async (call) => {
        if (call.method === 'POST' && call.path.includes('/1/')) await sync.promise
        return respond(call)
    })

    await choose(WORKING.email, '지금 동기화')
    await waitFor(() => expect(screen.getByRole('button', { name: 'working@example.com 메뉴' }).getAttribute('aria-busy')).toBe('true'))
    const locked = await openMenu(WORKING.email)
    expect(
        within(locked)
            .getAllByRole('menuitem')
            .map((item) => item.getAttribute('aria-disabled')),
    ).toEqual(['true', 'true'])
    fireEvent.keyDown(locked, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu') === null).toBe(true))

    await choose(FAILED.email, '지금 동기화')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('이미 동기화 중입니다.'))
    sync.resolve()
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('동기화를 시작했습니다.'))
    expect(getChanges(calls).map(([, path]) => path)).toEqual(['/api/mail/admin/accounts/1/sync', '/api/mail/admin/accounts/2/sync'])
})

test('그 사이에 없어진 계정이면 알리고 창을 닫은 뒤 목록을 다시 읽는다', async () => {
    const calls = await openList('', PERMISSIONS, (call) =>
        call.method === 'GET' ? respond(call) : createErrorResponse(404, 'MAIL_ACCOUNT_NOT_FOUND', 'not found'),
    )

    await choose(WORKING.email, '사용 중지')
    press('사용 중지')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(toast.showError).toHaveBeenCalledWith('이미 없는 메일 계정입니다.')
    await waitFor(() => expect(countReads(calls)).toBe(2))

    await choose(WORKING.email, '지금 동기화')
    await waitFor(() => expect(countReads(calls)).toBe(3))
})

test('바꿀 권한이 없으면 메뉴가 없다', async () => {
    await openList('', { ...PERMISSIONS, canWrite: false })
    expect(screen.queryAllByRole('button', { name: /메뉴$/ })).toEqual([])
})
