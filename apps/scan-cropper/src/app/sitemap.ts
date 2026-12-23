import type { MetadataRoute } from 'next'
import { DEFAULT_LOCALE, LOCALES } from '@shared/i18n/locale'
import { localePageUrl, SITE_UPDATED_AT } from '@shared/seo/site'

const PAGE_PATHS = ['/', '/pwa'] as const

const buildLanguages = (path: string) => {
    const languages: Record<string, string> = Object.fromEntries(LOCALES.map((locale) => [locale, localePageUrl(locale, path)]))
    languages['x-default'] = localePageUrl(DEFAULT_LOCALE, path)
    return languages
}

export default function sitemap(): MetadataRoute.Sitemap {
    return PAGE_PATHS.flatMap((path) =>
        LOCALES.map((locale) => ({
            url: localePageUrl(locale, path),
            lastModified: SITE_UPDATED_AT,
            alternates: { languages: buildLanguages(path) },
        })),
    )
}
