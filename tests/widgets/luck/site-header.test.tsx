import { beforeEach, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { recordLinkProps } from '@tests/support/luck/record-link-props'
import { LuckHeader } from '@widgets/luck/site-header/site-header'

beforeEach(() => recordLinkProps.mockClear())

test('이름은 홈으로 가고 미리 받지 않으며, 받은 칸과 테마 칸을 함께 둔다', () => {
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <LuckHeader>
                <span>회차 칸</span>
            </LuckHeader>
        </SiteProviders>,
    )

    expect(screen.getByRole('link', { name: '로또 6/45' }).getAttribute('href')).toBe('/')
    expect(recordLinkProps.mock.calls.length).toBeGreaterThan(0)
    expect(recordLinkProps.mock.calls.every(([props]) => props.prefetch === false)).toBe(true)
    expect(screen.getByText('회차 칸').closest('header')).not.toBeNull()
    expect(screen.getByRole('button', { name: /^테마: .+, 누르면 .+$/ })).toBeDefined()
})
