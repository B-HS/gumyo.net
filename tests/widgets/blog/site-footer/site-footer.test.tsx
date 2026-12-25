import { expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'

const getSiteSettings = mock()

mock.module('@entities/site-settings/site-settings', () => ({ getSiteSettings }))

const { BlogSiteFooter } = await import('@widgets/blog/site-footer/site-footer')

const PROFILE = { name: '김하늘' }
const ABOUT = [
    { slug: 'github', label: 'GitHub', href: 'https://github.com/haneul', icon: 'github' },
    { slug: 'mail', label: '메일', href: 'mailto:haneul@example.com', icon: 'mail' },
]

test('메일은 그 자리에서, 바깥 주소는 새 탭에서 연다', async () => {
    getSiteSettings.mockResolvedValue({ profile: PROFILE, about: ABOUT, tools: [] })
    render(await BlogSiteFooter({}))

    const about = within(screen.getByRole('navigation', { name: '소개' }))
    expect(about.getByRole('link', { name: /GitHub/ }).getAttribute('target')).toBe('_blank')
    expect(about.getByRole('link', { name: /메일/ }).getAttribute('target')).toBeNull()
    expect(about.getByText('haneul@example.com')).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: '도구' })).toBeNull()
    expect(screen.getByRole('contentinfo').textContent).toContain('김하늘')
})
