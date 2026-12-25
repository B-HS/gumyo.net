import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider } from 'next-themes'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'
import { LEAVE_REQUEST_EVENT } from '@shared/ui/request-leave'

const LABELS = { navigation: '', description: '', open: '', close: '', expand: '', collapse: '' }
const THEME_LABELS = { system: '시스템', light: '라이트', dark: '다크', action: '테마: {current}, 누르면 {next}' }
const ignore = () => undefined

test.each([true, false])('테마, 언어, 계정 순서로 놓고 고른 언어를 알린다: 접힘 %p', async (isCollapsed) => {
    const handleChange = mock()
    const { container } = render(
        <ThemeProvider scriptProps={{ type: 'application/json' }}>
            <TooltipProvider>
                <AppSidebarContext value={{ isCollapsed, isMobile: false, labels: LABELS, toggle: ignore, openMobile: ignore, closeMobile: ignore }}>
                    <SidebarFooter
                        themeLabels={THEME_LABELS}
                        locale={{ value: 'ko', label: '언어: {current}', menuLabel: '언어 선택', onChange: handleChange }}
                        account={<button type='button'>계정</button>}
                    />
                </AppSidebarContext>
            </TooltipProvider>
        </ThemeProvider>,
    )
    const names = [...container.querySelectorAll('button')].map((button) => button.getAttribute('aria-label') ?? button.textContent)
    expect(names).toEqual(['테마: 시스템, 누르면 라이트', '언어: 한국어', '계정'])

    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '언어: 한국어' }), { key: 'Enter' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }))
    expect(handleChange.mock.calls).toEqual([['en']])

    window.addEventListener(LEAVE_REQUEST_EVENT, (event) => event.preventDefault(), { once: true })
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '언어: 한국어' }), { key: 'Enter' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }))
    expect(handleChange).toHaveBeenCalledTimes(1)
})
