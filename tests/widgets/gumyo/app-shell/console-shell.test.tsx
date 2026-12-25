import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'editor,operator' }
const PERMISSIONS = { dashboard: ['read'], user: ['list'], session: ['list'], log: ['read'] }

const { showError } = setUpFakeToast()
const respond = mock<(path: string, body: unknown) => Promise<Response>>()
const push = mock()
let pathname = '/admin/sessions'

mock.module('next/navigation', () => ({ usePathname: () => pathname, useRouter: () => ({ push }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))

const { ConsoleShell } = await import('@widgets/gumyo/app-shell/console-shell.client')
const { ConsolePage } = await import('@widgets/gumyo/console-page/console-page')

const assign = spyOn(window.location, 'assign')

const renderShell = (permissions: Record<string, string[]> = PERMISSIONS, section: 'admin' | 'manage' = 'admin') =>
    render(
        <TooltipProvider>
            <ConsoleShell section={section} user={USER} permissions={permissions} defaultCollapsed={false}>
                <ConsolePage title='세션'>본문</ConsolePage>
            </ConsoleShell>
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

const openAccountMenu = async () =>
    act(async () => {
        fireEvent.keyDown(screen.getByRole('button', { name: '계정 메뉴, 홍길동' }), { key: 'Enter' })
    })

beforeEach(() => {
    pathname = '/admin/sessions'
    push.mockClear()
    assign.mockReset()
    assign.mockImplementation(() => undefined)
    respond.mockReset()
    respond.mockImplementation(async (path) => Response.json(path.endsWith('/sign-out') ? { success: true } : { user: USER }))
})

test('볼 수 있는 메뉴와 탭만 보이고 주소의 앞부분이 다른 탭에서도 메뉴가 켜진다', () => {
    renderShell()

    const menu = within(screen.getByRole('navigation', { name: '관리 화면' }))
    expect(menu.getAllByRole('link').map(({ textContent }) => textContent)).toEqual(['현황', '사용자', '로그'])
    expect(menu.getByRole('link', { name: '사용자' }).getAttribute('aria-current')).toBe('page')

    const tabs = within(screen.getByRole('navigation', { name: '사용자 탭' }))
    expect(tabs.getAllByRole('link').map(({ textContent }) => textContent)).toEqual(['사용자', '세션'])
})

test('보이는 탭이 하나면 탭 줄이 없다', () => {
    renderShell({ dashboard: ['read'], session: ['list'] })

    expect(screen.queryByRole('navigation', { name: '사용자 탭' })).toBeNull()
})

test('열릴 때 브라우저에서 세션을 한 번 읽는다', async () => {
    renderShell()

    await waitFor(() => expect(respond.mock.calls).toEqual([['/api/auth/get-session', null]]))
})

test('찾기는 단축키로 열고 이름으로 골라 옮긴다', async () => {
    renderShell()
    await act(async () => fireEvent.keyDown(window, { key: 'k', ctrlKey: true }))

    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: '세션' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    expect(push).not.toHaveBeenCalled()

    await act(async () => fireEvent.keyDown(input, { key: 'Enter' }))
    expect(push.mock.calls).toEqual([['/admin/sessions']])
    expect(screen.queryByRole('combobox')).toBeNull()
})

test('계정 메뉴에 역할과 화면 오가기, 정책이 있다', async () => {
    renderShell()
    await openAccountMenu()

    expect(document.querySelector('[data-slot="user-role-badges"]')?.textContent).toBe('편집자운영자')
    expect(screen.getAllByRole('menuitem').map((item) => [item.textContent, item.getAttribute('href')])).toEqual([
        ['내 화면', '/manage'],
        ['개인정보처리방침과 이용약관', '/policy'],
        ['로그아웃', null],
    ])
})

test('현황 권한이 없으면 관리 화면으로 가는 항목이 없다', async () => {
    pathname = '/manage'
    renderShell({}, 'manage')
    await openAccountMenu()

    expect(screen.queryByRole('menuitem', { name: '관리 화면' })).toBeNull()
})

test('로그아웃하면 문서를 새로 열어 로그인 화면으로 간다', async () => {
    renderShell()
    await openAccountMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' }))

    await waitFor(() => expect(assign.mock.calls).toEqual([['/admin/login']]))
    expect(push).not.toHaveBeenCalled()
})

test('로그아웃에 실패하면 화면에 남아 알린다', async () => {
    respond.mockImplementation(async () => Response.json({ message: 'failed' }, { status: 500 }))
    renderShell()
    await openAccountMenu()
    fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' }))

    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
    expect(assign).not.toHaveBeenCalled()
})
