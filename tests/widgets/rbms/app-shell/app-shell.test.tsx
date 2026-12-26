import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'
import { RBMS_SIDEBAR_COOKIE_NAME } from '@shared/rbms/constants/site'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />
let pathname = '/tables/insane1'

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({
    Link: LinkStub,
    usePathname: () => pathname,
    useRouter: () => ({ refresh: () => undefined }),
    getPathname: ({ href }: { href: string }) => `/ja${href}`,
}))
mock.module('@shared/i18n/use-switch-locale', () => ({ useSwitchLocale: () => ({ isPending: false, switchLocale: () => {} }) }))

const { ShellSidebarPortal } = await import('@features/app-shell/shell-sidebar-portal')
const { RbmsAppShell } = await import('@widgets/rbms/app-shell/app-shell')

const { shell, nav } = ko.common
const ACCOUNT_MENU_NAME = '계정 메뉴, 홍길동'
const PANEL_TEXT = '표 정보'
const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.test', image: null, role: 'user', loginId: 'hong' }
const originalFetch = globalThis.fetch

const open = (session: unknown, defaultCollapsed = false) => {
    globalThis.fetch = Object.assign(async () => Response.json(session), originalFetch)
    return render(
        <QueryClientProvider client={new QueryClient()}>
            <TooltipProvider>
                <RbmsAppShell defaultCollapsed={defaultCollapsed}>
                    <ShellSidebarPortal>{PANEL_TEXT}</ShellSidebarPortal>
                </RbmsAppShell>
            </TooltipProvider>
        </QueryClientProvider>,
    )
}

const openAccountMenu = async () => {
    const trigger = await screen.findByRole('button', { name: ACCOUNT_MENU_NAME })
    trigger.focus()
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    const items = await screen.findAllByRole('menuitem')
    return items.map((item) => [item.textContent, item.getAttribute('href')])
}

beforeEach(() => {
    pathname = '/tables/insane1'
})

afterEach(() => {
    globalThis.fetch = originalFetch
    writeBrowserCookie(RBMS_SIDEBAR_COOKIE_NAME, '', 0)
})

test('메뉴 여덟 개를 정한 순서로 보이고 아래 주소에서도 자기 메뉴를 켠다', () => {
    open(null)
    const links = within(screen.getByRole('navigation', { name: shell.mainNav })).getAllByRole('link')

    expect(links.map(({ textContent }) => textContent)).toEqual([
        nav.home,
        nav.search,
        nav.leaderboards,
        nav.guide,
        nav.folders,
        nav.tables,
        nav.courses,
        nav.ai,
    ])
    expect(links.filter((link) => link.hasAttribute('aria-current')).map(({ textContent }) => textContent)).toEqual([nav.tables])
    expect(screen.getByText(PANEL_TEXT).closest('aside')).toBeTruthy()
})

test('접으면 화면의 패널을 숨기고 바닥의 칸은 남긴다', () => {
    open(null, true)

    expect(screen.getByText(PANEL_TEXT)).toHaveProperty('hidden', true)
    expect(screen.getByRole('button', { name: /^테마/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^언어/ })).toBeTruthy()
})

describe('계정 칸', () => {
    test('비로그인이면 지금 화면으로 돌아오는 로그인 링크다', async () => {
        open(null)
        const link = await screen.findByRole('link', { name: shell.signIn })

        expect(link.getAttribute('href')).toBe('/login?next=%2Fja%2Ftables%2Finsane1')
    })

    test('로그인 화면에서는 돌아올 주소를 넣지 않는다', async () => {
        pathname = '/signup'
        open(null)
        const link = await screen.findByRole('link', { name: shell.signIn })

        expect(link.getAttribute('href')).toBe('/login')
    })

    test('세션을 읽는 동안에는 로그인 링크를 보이지 않는다', async () => {
        open({ user: USER })

        expect(screen.queryByRole('link', { name: shell.signIn })).toBeNull()
        await waitFor(() => expect(screen.getByRole('button', { name: ACCOUNT_MENU_NAME })).toBeTruthy())
    })

    test('게임 계정이 있으면 내 페이지가, 없으면 연결이 첫 항목이다', async () => {
        const view = open({ user: USER })
        expect(await openAccountMenu()).toEqual([
            [shell.myPage, '/players/hong'],
            [shell.myFolders, '/folders'],
            [shell.settings, '/settings'],
            [shell.signOut, null],
        ])
        view.unmount()

        open({ user: { ...USER, loginId: null, role: 'admin' } })
        const items = await openAccountMenu()
        expect(items[0]).toEqual([shell.connectAccount, '/connect'])
        expect(items).toContainEqual([shell.buildAdmin, '/admin/builds'])
    })
})
