import type { ReactNode } from 'react'
import type { Metadata, Viewport } from 'next'
import { Toaster } from '@sharpening/core/components/toast'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { LOCALES, resolveLocale } from '@shared/i18n/locale'
import { buildMetadata, buildViewport } from '@shared/seo/metadata'
import { PwaRegistration } from '@shared/ui/pwa-registration'
import '@app/globals.css'

type LocaleLayoutProps = {
    children: ReactNode
    params: Promise<{ locale: string }>
}

export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }))

export const generateMetadata = async ({ params }: Pick<LocaleLayoutProps, 'params'>): Promise<Metadata> => {
    const { locale } = await params
    return buildMetadata(resolveLocale(locale))
}

export const viewport: Viewport = buildViewport()

const LocaleLayout = async ({ children, params }: LocaleLayoutProps) => {
    const { locale } = await params
    const resolvedLocale = resolveLocale(locale)
    const isVercel = process.env.VERCEL === '1'

    return (
        <html lang={resolvedLocale} data-scroll-behavior='smooth' data-theme='light' data-palette='warm' data-radius='micro'>
            <body className='min-h-dvh'>
                {children}
                <Toaster position='top-center' />
                <PwaRegistration />
                {isVercel && (
                    <>
                        <Analytics />
                        <SpeedInsights />
                    </>
                )}
            </body>
        </html>
    )
}

export default LocaleLayout
