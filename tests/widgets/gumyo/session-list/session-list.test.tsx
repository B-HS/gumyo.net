import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const respondToAuth = mock<(path: string, body: unknown) => Promise<Response>>()

mock.module('next/navigation', () => ({ usePathname: () => '/admin/sessions', useRouter: () => ({ push: mock(), replace: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respondToAuth) }))

const { SessionList } = await import('@widgets/gumyo/session-list/session-list.client')

const { showError } = setUpFakeToast()

const VIEWER_ID = 'admin-1'
const OWN = {
    id: 'session-1',
    userId: VIEWER_ID,
    userEmail: 'admin@example.com',
    ipAddress: '192.0.2.1',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    impersonatedBy: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    expiresAt: '2999-01-01T00:00:00.000Z',
    isCurrent: true,
}
const OTHER = { ...OWN, id: 'session-2', userId: 'user-2', userEmail: 'member@example.com', userAgent: null, isCurrent: false }
const ACTIVE_TOTAL = 3

const createPage = (sessions: readonly (typeof OWN | typeof OTHER)[], total = sessions.length) =>
    Response.json({ success: true, data: sessions, pagination: { page: 1, limit: 20, total, totalPages: 1 } })

const renderList = (canRevoke = true) =>
    render(
        <TooltipProvider>
            <SessionList query={{ page: 1 }} viewerId={VIEWER_ID} canRevoke={canRevoke} canOpenUsers />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

const chooseFromMenu = async (rowName: string, action: string) => {
    fireEvent.keyDown(await screen.findByRole('button', { name: `${rowName} 메뉴` }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: action }))
    return within(await screen.findByRole('alertdialog'))
}

beforeEach(() => {
    respondToAuth.mockReset()
    respondToAuth.mockImplementation(async () => Response.json({ success: true }))
})

afterEach(() => mock.restore())

test('지금 세션을 표시하고, 기기는 줄이고, 원문은 빠른 보기에만 둔다', async () => {
    stubHub(() => createPage([OWN, OTHER]))
    renderList()

    await screen.findByText('Chrome, macOS')
    expect(screen.getAllByText('지금 세션')).toHaveLength(1)
    expect(screen.getByText('알 수 없는 기기')).toBeTruthy()
    expect(screen.queryByText(OWN.userAgent)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: `${OWN.userEmail} Chrome, macOS 빠른 보기` }))
    expect(within(screen.getByRole('dialog')).getByText(OWN.userAgent)).toBeTruthy()
})

test('기기 하나는 그 세션만 끊고, 이 브라우저가 아니면 로그아웃을 말하지 않는다', async () => {
    const calls = stubHub(({ method }) =>
        method === 'DELETE' ? createDataResponse({ id: OTHER.id, userId: OTHER.userId }) : createPage([OWN, OTHER]),
    )
    renderList()

    const dialog = await chooseFromMenu(`${OTHER.userEmail} 알 수 없는 기기`, '이 기기 끊기')
    expect(dialog.getByText(/알 수 없는 기기 · member@example.com/).textContent).not.toContain('이 브라우저도')
    fireEvent.click(dialog.getByRole('button', { name: '끊기' }))

    await waitFor(() => expect(screen.queryAllByRole('alertdialog')).toHaveLength(0))
    expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/admin/sessions/session-2'])
    expect(respondToAuth).not.toHaveBeenCalled()
})

test('지금 세션이면 이 브라우저도 로그아웃된다고 알린다', async () => {
    stubHub(() => createPage([OWN]))
    renderList()

    const dialog = await chooseFromMenu(`${OWN.userEmail} Chrome, macOS`, '이 기기 끊기')
    expect(dialog.getByText(/이 브라우저도 로그아웃됩니다\./)).toBeTruthy()
})

test('모든 기기는 그 사용자의 유효한 세션 수를 적고 그 사용자의 것만 끊는다', async () => {
    const calls = stubHub(({ path }) => (path.includes('userId=') ? createPage([OTHER], ACTIVE_TOTAL) : createPage([OWN, OTHER])))
    renderList()

    const dialog = await chooseFromMenu(`${OTHER.userEmail} 알 수 없는 기기`, '이 사용자의 모든 기기 끊기')
    expect((await dialog.findByText(/유효한 세션 3개/)).textContent).toContain(OTHER.userEmail)
    expect(calls.at(-1)?.path).toBe('/api/admin/sessions?userId=user-2&limit=1')
    fireEvent.click(dialog.getByRole('button', { name: '모두 끊기' }))

    await waitFor(() => expect(screen.queryAllByRole('alertdialog')).toHaveLength(0))
    expect(respondToAuth.mock.calls).toEqual([['/api/auth/admin/revoke-user-sessions', { userId: OTHER.userId }]])
    expect(calls.every(({ method }) => method === 'GET')).toBe(true)
})

test('이미 끊긴 세션이면 알리고 창을 닫고, 거절되면 창이 남는다', async () => {
    const answers = [createErrorResponse(403, 'FORBIDDEN', 'no'), createErrorResponse(404, 'NOT_FOUND', 'gone')]
    stubHub(({ method }) => (method === 'DELETE' && answers.shift()) || createPage([OTHER]))
    renderList()

    const dialog = await chooseFromMenu(`${OTHER.userEmail} 알 수 없는 기기`, '이 기기 끊기')
    fireEvent.click(dialog.getByRole('button', { name: '끊기' }))
    await waitFor(() => expect(showError).toHaveBeenCalledWith('권한이 없습니다.'))
    fireEvent.click(await dialog.findByRole('button', { name: '끊기' }))
    await waitFor(() => expect(showError).toHaveBeenCalledWith('이미 없는 항목입니다.'))
    await waitFor(() => expect(screen.queryAllByRole('alertdialog')).toHaveLength(0))
})

test('끊을 권한이 없으면 메뉴가 없다', async () => {
    stubHub(() => createPage([OWN]))
    renderList(false)

    await screen.findByText('Chrome, macOS')
    expect(screen.queryByRole('button', { name: /메뉴$/ })).toBeNull()
})
