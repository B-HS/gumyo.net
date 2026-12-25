import { hasLocale } from 'next-intl'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/scan-cropper/globals.css'
import { PwaRegistration } from '@features/scan-cropper/pwa-registration/pwa-registration.client'
import { OWNER, SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { SEO_KEYWORDS, WARM_THEME_COLOR } from '@shared/scan-cropper/constants/site'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { getShareImage } from '@shared/scan-cropper/lib/get-share-image'
import { ScanCropperProviders } from '@shared/scan-cropper/providers/scan-cropper-providers.client'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

type ScanCropperLayoutProps = LayoutProps<'/sites/scan-cropper/[locale]'>

const ICONS: Metadata['icons'] = {
    icon: [
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/icons/icon-192.png'],
}

export const dynamicParams = false

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }))

export const generateMetadata = async ({ params }: Pick<ScanCropperLayoutProps, 'params'>) => {
    const { locale: segment } = await params
    const locale = hasLocale(LOCALES, segment) ? segment : SITES['scan-cropper'].defaultLocale

    const { title, description } = SCAN_CROPPER_CATALOGS[locale].seo
    const { name, origin } = SITES['scan-cropper']

    return createRootMetadata('scan-cropper', {
        title,
        description,
        locale,
        image: getShareImage(locale),
        overrides: {
            authors: [{ name: OWNER.name, url: origin }],
            category: 'Utilities',
            keywords: SEO_KEYWORDS[locale],
            icons: ICONS,
            manifest: '/manifest.webmanifest',
            appleWebApp: { capable: true, title: name, statusBarStyle: 'default' },
            formatDetection: { email: false, address: false, telephone: false },
            referrer: 'strict-origin-when-cross-origin',
        },
    })
}

export const viewport: Viewport = { viewportFit: 'cover', themeColor: WARM_THEME_COLOR, colorScheme: 'light' }

const RootLayout: FC<ScanCropperLayoutProps> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(LOCALES, locale)) notFound()

    return (
        <SiteDocument lang={locale} palette='warm' fixedTheme='light' className={monoFont.variable} bodyClassName='min-h-dvh'>
            <ScanCropperProviders theme={null} initialLocale={locale}>
                {children}
            </ScanCropperProviders>
            <PwaRegistration />
        </SiteDocument>
    )
}

export default RootLayout
