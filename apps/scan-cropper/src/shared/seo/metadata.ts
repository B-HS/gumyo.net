import type { Metadata, Viewport } from 'next'
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@shared/i18n/locale'
import { MESSAGES } from '@shared/i18n/messages'
import {
    AUTHOR_NAME,
    localePageUrl,
    OG_IMAGE_HEIGHT,
    OG_IMAGE_PATH,
    OG_IMAGE_WIDTH,
    OG_LOCALE,
    SEO_KEYWORDS,
    SITE_NAME,
    SITE_URL,
} from '@shared/seo/site'

const buildPageMetadata = (locale: Locale, path: string, title: string, description: string): Metadata => {
    const messages = MESSAGES[locale]
    const pageUrl = localePageUrl(locale, path)
    const languages: Record<string, string> = Object.fromEntries(LOCALES.map((value) => [value, localePageUrl(value, path)]))
    languages['x-default'] = localePageUrl(DEFAULT_LOCALE, path)
    const alternateLocale = LOCALES.filter((value) => value !== locale).map((value) => OG_LOCALE[value])
    const ogAlt = messages['seo.ogAlt']

    return {
        metadataBase: new URL(SITE_URL),
        title: { absolute: title },
        description,
        applicationName: SITE_NAME,
        authors: [{ name: AUTHOR_NAME, url: SITE_URL }],
        creator: AUTHOR_NAME,
        publisher: AUTHOR_NAME,
        category: 'Utilities',
        keywords: SEO_KEYWORDS[locale],
        alternates: {
            canonical: pageUrl,
            languages,
        },
        openGraph: {
            type: 'website',
            url: pageUrl,
            siteName: SITE_NAME,
            title,
            description,
            locale: OG_LOCALE[locale],
            alternateLocale,
            images: [
                {
                    url: OG_IMAGE_PATH,
                    width: OG_IMAGE_WIDTH,
                    height: OG_IMAGE_HEIGHT,
                    alt: ogAlt,
                    type: 'image/png',
                },
            ],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [{ url: OG_IMAGE_PATH, alt: ogAlt }],
        },
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                'max-image-preview': 'large',
                'max-snippet': -1,
                'max-video-preview': -1,
            },
        },
        icons: {
            icon: [
                { url: '/icon.svg', type: 'image/svg+xml' },
                { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            ],
            apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
            shortcut: ['/icons/icon-192.png'],
        },
        manifest: '/manifest.webmanifest',
        appleWebApp: {
            capable: true,
            title: SITE_NAME,
            statusBarStyle: 'default',
        },
        formatDetection: {
            email: false,
            address: false,
            telephone: false,
        },
        referrer: 'strict-origin-when-cross-origin',
    }
}

export const buildMetadata = (locale: Locale): Metadata =>
    buildPageMetadata(locale, '/', MESSAGES[locale]['seo.title'], MESSAGES[locale]['seo.description'])

export const buildPwaMetadata = (locale: Locale): Metadata =>
    buildPageMetadata(locale, '/pwa', MESSAGES[locale]['pwa.metaTitle'], MESSAGES[locale]['pwa.metaDescription'])

export const buildViewport = (): Viewport => ({
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: '#f4f2ec',
    colorScheme: 'light',
})
