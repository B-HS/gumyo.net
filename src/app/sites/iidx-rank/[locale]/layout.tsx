import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/iidx-rank/globals.css'
import { LOCALES } from '@shared/i18n/locale'
import { IIDX_RANK_THEME } from '@shared/iidx-rank/constants/site'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

export const generateMetadata = async () => {
    const t = await getTranslations('app')

    return createRootMetadata('iidx-rank', {
        locale: await getLocale(),
        title: t('title'),
        description: t('description'),
        overrides: { icons: { icon: { url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' } } },
    })
}

const RootLayout: FC<LayoutProps<'/sites/iidx-rank/[locale]'>> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(LOCALES, locale)) notFound()

    const t = await getTranslations('ui')

    return (
        <SiteDocument
            lang={locale}
            className={monoFont.variable}
            bodyClassName='min-h-dvh bg-background md:h-dvh md:overflow-hidden font-sans text-foreground antialiased'>
            <NextIntlClientProvider>
                <SiteProviders theme={IIDX_RANK_THEME} hasQuery hasTooltip toaster={{ containerAriaLabel: t('notifications') }}>
                    {children}
                </SiteProviders>
            </NextIntlClientProvider>
        </SiteDocument>
    )
}

export default RootLayout
