import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/trip/globals.css'
import { getSiteConfig } from '@shared/constants/site'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { LOCALES } from '@shared/i18n/locale'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { createWebSiteNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { getSiteOrigin } from '@shared/server/site-origin'
import { MotionProvider } from '@shared/trip/ui/motion-provider'
import { monoFont } from '@shared/ui/fonts'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { SiteDocument } from '@shared/ui/site-document'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.home')
    return createRootMetadata('trip', { locale: await getLocale(), description: t('description') })
}

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<LayoutProps<'/sites/trip/[locale]'>> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(LOCALES, locale)) notFound()

    const { name } = getSiteConfig('trip')
    const origin = getSiteOrigin('trip')
    const graph = [
        createWebSiteNode({ name, url: new URL(getLocalizedPath('trip', '/', locale), origin).toString(), inLanguage: locale }),
        { '@type': 'Organization', name, 'url': new URL('/', origin).toString() },
    ]

    return (
        <SiteDocument lang={locale} className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
            <NextIntlClientProvider>
                <SiteProviders
                    theme={{ ...DEFAULT_SITE_THEME, hasHotkey: true }}
                    hasQuery
                    hasTooltip
                    toaster={{}}
                    sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
                    <MotionProvider>{children}</MotionProvider>
                </SiteProviders>
            </NextIntlClientProvider>
            <JsonLdScript graph={graph} />
        </SiteDocument>
    )
}

export default RootLayout
