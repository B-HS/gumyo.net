import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { Locale } from '@shared/i18n/locale'
import { AUTHOR_EMAIL, SITE_UPDATED_AT } from '@shared/scan-cropper/constants/site'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { SeoContent } from '@widgets/scan-cropper/seo-content/seo-content'

const renderContent = (initialLocale: Locale) =>
    render(
        <ScanCropperProviders theme={null} initialLocale={initialLocale}>
            <SeoContent />
        </ScanCropperProviders>,
    )

test.each(['ko', 'ja', 'en'] as const)('%s 화면의 갱신일은 상수에서 나온다', (locale) => {
    const { container } = renderContent(locale)
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(SITE_UPDATED_AT))

    expect(container.textContent).toContain(date)
})

test('단계 네 개와 설명 여섯 칸, 메일 링크 두 자리가 있다', () => {
    renderContent('ko')

    expect(screen.getByRole('region', { name: '사용 방법' })).toBeDefined()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(10)
    expect(screen.getAllByRole('link', { name: AUTHOR_EMAIL }).map((link) => link.getAttribute('href'))).toEqual([
        `mailto:${AUTHOR_EMAIL}`,
        `mailto:${AUTHOR_EMAIL}`,
    ])
})
