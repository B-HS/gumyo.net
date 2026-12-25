import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale } from 'next-intl/server'
import type { Viewport } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/mail/globals.css'
import { SITES } from '@shared/constants/site'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SHARPENING_LABELS } from '@shared/i18n/sharpening-labels'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { ROOT_VIEWPORT } from '@shared/lib/seo/root-viewport.constant'
import { MAIL_DESCRIPTION } from '@shared/mail/constants/site'
import { mailRouting } from '@shared/mail/i18n/routing'
import { MailProviders } from '@shared/mail/providers/mail-providers.client'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

const NO_INDEX_ROBOTS = { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } }

export const generateMetadata = async () =>
    createRootMetadata('mail', {
        description: MAIL_DESCRIPTION,
        locale: await getLocale(),
        overrides: {
            robots: NO_INDEX_ROBOTS,
            icons: { icon: '/favicon.ico', apple: '/icons/apple-touch-icon.png' },
            manifest: '/manifest.webmanifest',
            appleWebApp: { capable: true, statusBarStyle: 'default', title: SITES.mail.name },
            formatDetection: { telephone: false },
        },
    })

export const viewport: Viewport = { ...ROOT_VIEWPORT, viewportFit: 'cover', interactiveWidget: 'resizes-content' }

const RootLayout: FC<LayoutProps<'/sites/mail/[locale]'>> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(mailRouting.locales, locale)) notFound()

    return (
        <SiteDocument lang={locale} className={monoFont.variable} bodyClassName='antialiased'>
            <NextIntlClientProvider>
                <SiteProviders
                    theme={DEFAULT_SITE_THEME}
                    hasQuery
                    hasTooltip
                    toaster={{ position: 'bottom-right' }}
                    sharpening={{ locale, labels: SHARPENING_LABELS[locale] }}>
                    <MailProviders>{children}</MailProviders>
                </SiteProviders>
            </NextIntlClientProvider>
        </SiteDocument>
    )
}

export default RootLayout
