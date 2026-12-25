import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/portfolio/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { PORTFOLIO_IMAGE, PORTFOLIO_KEYWORDS, PORTFOLIO_TITLE, PORTFOLIO_TITLE_TEMPLATE } from '@shared/portfolio/constants/seo'
import { PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata')

    return createRootMetadata('portfolio', {
        title: PORTFOLIO_TITLE,
        description: t('description'),
        locale: await getLocale(),
        image: PORTFOLIO_IMAGE,
        overrides: { title: { default: PORTFOLIO_TITLE, template: PORTFOLIO_TITLE_TEMPLATE }, keywords: PORTFOLIO_KEYWORDS },
    })
}

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<LayoutProps<'/sites/portfolio/[locale]'>> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(PORTFOLIO_LOCALES, locale)) notFound()

    return (
        <SiteDocument lang={locale} className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
            <NextIntlClientProvider>
                <SiteProviders
                    theme={{ ...DEFAULT_SITE_THEME, hasHotkey: true }}
                    hasTooltip
                    sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
                    {children}
                </SiteProviders>
            </NextIntlClientProvider>
        </SiteDocument>
    )
}

export default RootLayout
