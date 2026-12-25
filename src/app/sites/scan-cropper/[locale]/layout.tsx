import { hasLocale } from 'next-intl'
import type { Viewport } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import '@app/sites/scan-cropper/globals.css'
import { SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { monoFont } from '@shared/ui/fonts'
import { SiteDocument } from '@shared/ui/site-document'

type ScanCropperLayoutProps = LayoutProps<'/sites/scan-cropper/[locale]'>

export const dynamicParams = false

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }))

export const generateMetadata = async ({ params }: Pick<ScanCropperLayoutProps, 'params'>) => {
    const { locale: segment } = await params
    const locale = hasLocale(LOCALES, segment) ? segment : SITES['scan-cropper'].defaultLocale

    return createRootMetadata('scan-cropper', {
        ...SCAN_CROPPER_CATALOGS[locale].seo,
        locale,
        overrides: { icons: { icon: { url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' } } },
    })
}

export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#f4f2ec', colorScheme: 'light' }

const RootLayout: FC<ScanCropperLayoutProps> = async ({ children, params }) => {
    const { locale } = await params
    if (!hasLocale(LOCALES, locale)) notFound()

    return (
        <SiteDocument lang={locale} palette='warm' fixedTheme='light' className={monoFont.variable} bodyClassName='min-h-dvh'>
            <SiteProviders theme={null} toaster={{ position: 'top-center', containerAriaLabel: SCAN_CROPPER_CATALOGS[locale].ui.notifications }}>
                {children}
            </SiteProviders>
        </SiteDocument>
    )
}

export default RootLayout
