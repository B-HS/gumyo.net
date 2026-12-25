import { beforeEach, describe, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { ThemeButton } from '@shared/ui/theme-button'

const LABELS = { system: '시스템', light: '라이트', dark: '다크', action: '테마: {current}, 누르면 {next}' }

const themeButton = (
    <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
        <ThemeButton labels={LABELS} />
    </SiteProviders>
)

beforeEach(() => {
    localStorage.clear()
})

describe('ThemeButton', () => {
    test('이름에 지금 단계와 다음 단계를 담고 세 단계로 돈다', () => {
        render(themeButton)
        const button = screen.getByRole('button')
        const steps = ['system', 'light', 'dark'].map(() => {
            const step = [button.getAttribute('data-theme-mode'), button.getAttribute('aria-label')]
            fireEvent.click(button)
            return step
        })

        expect(steps).toEqual([
            ['system', '테마: 시스템, 누르면 라이트'],
            ['light', '테마: 라이트, 누르면 다크'],
            ['dark', '테마: 다크, 누르면 시스템'],
        ])
        expect(button.getAttribute('data-theme-mode')).toBe('system')
    })

    test('hydration 전에는 이름이 없는 빈 칸이고 탭 순서에 들지 않는다', () => {
        const html = renderToStaticMarkup(themeButton)

        expect(html).toContain('data-theme-mode="loading"')
        expect(html).not.toContain('<button')
    })
})
