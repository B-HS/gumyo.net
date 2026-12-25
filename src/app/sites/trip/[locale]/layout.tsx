import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/trip/globals.css'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { LOCALES } from '@shared/i18n/locale'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.home')
    return createRootMetadata('trip', { locale: await getLocale(), description: t('description') })
}

export const viewport = ROOT_VIEWPORT

const RootLayout: FC<LayoutProps<'/sites/trip/[locale]'>> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(LOCALES, locale)) notFound()

    const t = await getTranslations('ui')

    return (
        <SiteDocument lang={locale} className={monoFont.variable} bodyClassName='flex min-h-dvh flex-col'>
            <NextIntlClientProvider>
                <SiteProviders
                    theme={{ ...DEFAULT_SITE_THEME, hasHotkey: true }}
                    hasQuery
                    hasTooltip
                    toaster={{ containerAriaLabel: t('notifications') }}>
                    {children}
                </SiteProviders>
            </NextIntlClientProvider>
        </SiteDocument>
    )
}

export default RootLayout
