import { afterEach, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SIDEBAR_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import ko from '@shared/iidx-rank/messages/ko.json'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'
import { mockNextIntl } from '@tests/support/next-intl'

const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, usePathname: () => '/board/12' }))
mock.module('@shared/i18n/use-switch-locale', () => ({ useSwitchLocale: () => ({ isPending: false, switchLocale: () => {} }) }))

const { IidxAppShell } = await import('@widgets/iidx-rank/app-shell/app-shell')
const { ShellSidebarPortal } = await import('@widgets/iidx-rank/app-shell/shell-sidebar-portal')

const PANEL_TEXT = '거르기 패널'

const open = (defaultCollapsed: boolean) =>
    render(
        <TooltipProvider>
            <IidxAppShell account={<button type='button'>계정</button>} defaultCollapsed={defaultCollapsed}>
                <ShellSidebarPortal>{PANEL_TEXT}</ShellSidebarPortal>
            </IidxAppShell>
        </TooltipProvider>,
    )

afterEach(() => writeBrowserCookie(SIDEBAR_COOKIE_NAME, '', 0))

test('메뉴 아래의 빈 자리에 화면의 패널을 그리고 메뉴에는 넣지 않는다', () => {
    open(false)

    const menu = screen.getByRole('navigation', { name: ko.navigation.primaryNav })
    const links = within(menu).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/users', '/board', '/table'])
    expect(links.filter((link) => link.hasAttribute('aria-current')).map(({ textContent }) => textContent)).toEqual([ko.navigation.board])
    expect(screen.getByText(PANEL_TEXT).closest('aside')).toBeTruthy()
    expect(menu.textContent).not.toContain(PANEL_TEXT)
    expect(screen.getByRole('link', { name: ko.navigation.privacy }).getAttribute('href')).toBe('/privacy')
})

test('접으면 패널과 방침 링크를 숨기고 바닥의 세 칸은 남긴다', () => {
    open(true)

    expect(screen.getByText(PANEL_TEXT)).toHaveProperty('hidden', true)
    expect(screen.queryByRole('link', { name: ko.navigation.privacy })).toBeNull()
    expect(screen.getByRole('button', { name: /^테마/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^언어/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: '계정' })).toBeTruthy()
})
