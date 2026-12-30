import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/rbms/globals.css'
import { LOCALES } from '@shared/i18n/locale'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { DARK_ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { RBMS_THEME } from '@shared/rbms/constants/site'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'
import { SessionWatcher } from '@widgets/rbms/app-shell/session-watcher'

const ICONS = {
    icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: { url: '/apple-icon.png', sizes: '180x180' },
}

export const viewport = DARK_ROOT_VIEWPORT

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.site')])

    return createRootMetadata('rbms', { locale, description: t('description'), overrides: { icons: ICONS } })
}

const RootLayout: FC<LayoutProps<'/sites/rbms/[locale]'>> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(LOCALES, locale)) notFound()

    const t = await getTranslations('ui')

    return (
        <SiteDocument
            lang={locale}
            className={monoFont.variable}
            bodyClassName='min-h-dvh bg-background md:h-dvh md:overflow-hidden font-sans text-foreground antialiased'>
            <NextIntlClientProvider>
                <SiteProviders
                    theme={RBMS_THEME}
                    hasQuery
                    hasTooltip
                    toaster={{ containerAriaLabel: t('notifications') }}
                    sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
                    <SessionWatcher />
                    {children}
                </SiteProviders>
            </NextIntlClientProvider>
        </SiteDocument>
    )
}

export default RootLayout
