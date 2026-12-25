import { beforeEach, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { renderToString } from 'react-dom/server'
import { ThemeCell } from '@features/mail/theme-cell/theme-cell'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const Cell: FC = () => (
    <MailIntlWrapper>
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <ThemeCell className='border-s border-border' />
        </SiteProviders>
    </MailIntlWrapper>
)

beforeEach(() => localStorage.clear())

test.each([
    ['light', 'Theme: Light mode (click for Dark mode)', 'dark'],
    ['dark', 'Theme: Dark mode (click for System)', 'system'],
    ['system', 'Theme: System (click for Light mode)', 'light'],
    ['sepia', 'Theme: System (click for Light mode)', 'light'],
])('저장된 테마가 %s 이면 이름에 현재와 다음을 넣고 누르면 다음 테마로 바꾼다', (current, label, next) => {
    localStorage.setItem(DEFAULT_SITE_THEME.storageKey, current)
    render(<Cell />)

    fireEvent.click(screen.getByRole('button', { name: label }))

    expect(localStorage.getItem(DEFAULT_SITE_THEME.storageKey)).toBe(next)
})

test('서버에서는 테마 아이콘 없이 같은 크기의 누를 수 없는 칸을 그린다', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(<Cell />)
    const button = container.querySelector('button')

    expect(button?.getAttribute('aria-label')).toBe('Theme')
    expect(button?.disabled).toBe(true)
    expect(button?.getAttribute('data-size')).toBe('bar-icon')
    expect(button?.querySelector('svg')).toBeNull()
})

test('막대의 칸 크기로 그리고 쓰는 곳이 준 선을 받는다', () => {
    render(<Cell />)
    const button = screen.getByRole('button', { name: 'Theme: System (click for Light mode)' })

    expect(button.getAttribute('data-size')).toBe('bar-icon')
    expect(button.className).toContain('border-s')
})
