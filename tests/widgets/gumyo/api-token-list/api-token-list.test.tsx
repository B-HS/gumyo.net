import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ usePathname: () => '/admin/api-tokens', useRouter: () => ({ push: mock(), replace: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json({})) }))

const { ApiTokenList } = await import('@widgets/gumyo/api-token-list/api-token-list.client')

const { showSuccess, showError } = setUpFakeToast()

const TOKEN = {
    id: 7,
    userId: 'user-1',
    userEmail: 'member@example.com',
    name: '백업 스크립트',
    last4: 'ab12',
    permissions: ['own:calendar:read', 'own:drive:read', 'all:post:write'],
    perMinute: 60,
    expiresAt: null,
    lastUsedAt: '2026-01-01T15:30:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
}
const EXPIRED = {
    ...TOKEN,
    id: 8,
    name: null,
    last4: null,
    permissions: ['all:rbms:write'],
    perMinute: null,
    expiresAt: '2020-01-01T00:00:00.000Z',
    lastUsedAt: null,
}

const openMenu = async (name: string, item: string) => {
    fireEvent.keyDown(await screen.findByRole('button', { name }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: item }))
}

const createPage = (tokens: readonly (typeof TOKEN | typeof EXPIRED)[]) =>
    Response.json({ success: true, data: tokens, pagination: { page: 1, limit: 20, total: tokens.length, totalPages: 1 } })

const renderList = (canRevoke = true) =>
    render(
        <TooltipProvider>
            <ApiTokenList query={{ page: 1 }} canRevoke={canRevoke} canOpenUsers />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

afterEach(() => mock.restore())

test('만료와 사용이 없는 토큰을 글자로 보인다', async () => {
    stubHub(() => createPage([TOKEN, EXPIRED]))
    renderList(false)

    expect(await screen.findByText('만료 없음')).toBeTruthy()
    expect(screen.getByText('만료됨')).toBeTruthy()
    expect(screen.getByText('쓴 적 없음')).toBeTruthy()
    expect(screen.getByText('이름 없는 토큰')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('button', { name: 'member@example.com 백업 스크립트 메뉴' }), { key: 'Enter' })
    expect((await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)).toEqual(['권한 보기', '요청 한도'])
})

test('토큰의 끝, 권한, 한도를 보이고 권한은 모두 볼 수 있다', async () => {
    stubHub(() => createPage([TOKEN, EXPIRED]))
    renderList()

    expect(await screen.findByText('hub_…ab12')).toBeTruthy()
    expect(screen.getByText('일정 읽기, 파일 읽기 외 1개')).toBeTruthy()
    expect(screen.getByText('[관리] R-BMS 쓰기')).toBeTruthy()
    expect(screen.getByText('1분에 60회')).toBeTruthy()
    expect(screen.getByText('제한 없음')).toBeTruthy()

    await openMenu('member@example.com 백업 스크립트 메뉴', '권한 보기')
    const view = within(await screen.findByRole('dialog', { name: '백업 스크립트' }))
    expect(view.getByRole('region', { name: '내 자료 권한' }).textContent).toContain('파일읽기')
    expect(view.getByRole('region', { name: '관리 기능 권한' }).textContent).toContain('글쓰기')
})

test('이름과 마지막 사용을 적어 묻고, 고른 토큰만 폐기한다', async () => {
    const calls = stubHub(({ method }) => (method === 'DELETE' ? createDataResponse({ id: TOKEN.id }) : createPage([TOKEN, EXPIRED])))
    renderList()

    await openMenu('member@example.com 백업 스크립트 메뉴', '폐기')
    const dialog = within(screen.getByRole('alertdialog'))
    expect(dialog.getByText("'백업 스크립트' 토큰을 폐기할까요?")).toBeTruthy()
    expect(dialog.getByText(/마지막 사용 2026.*00:30/)).toBeTruthy()
    expect(calls.some(({ method }) => method === 'DELETE')).toBe(false)

    fireEvent.click(dialog.getByRole('button', { name: '폐기' }))
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('토큰을 폐기했습니다.'))
    expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/admin/api-tokens/7'])
    await waitFor(() => expect(screen.queryAllByRole('alertdialog')).toHaveLength(0))
})

test('폐기가 거절되면 알리고 창이 남는다', async () => {
    stubHub(({ method }) => (method === 'DELETE' ? createErrorResponse(403, 'FORBIDDEN', 'no') : createPage([TOKEN])))
    renderList()

    await openMenu('member@example.com 백업 스크립트 메뉴', '폐기')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '폐기' }))
    await waitFor(() => expect(showError).toHaveBeenCalledWith('권한이 없습니다.'))
    expect(screen.getByRole('alertdialog')).toBeTruthy()
})
