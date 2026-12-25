import type { MetadataRoute } from 'next'
import type { SiteId } from '@shared/constants/site'
import { getLanguageAlternates, getLocalizedUrl, getSiteLocales } from '@shared/lib/seo/localized-url'
import { getSiteOrigin } from '@shared/server/site-origin'

type SitemapEntryOptions = Pick<MetadataRoute.Sitemap[number], 'lastModified' | 'changeFrequency' | 'priority'>

export const createSitemapEntries = (site: SiteId, path: string, options: SitemapEntryOptions = {}) => {
    const origin = getSiteOrigin(site)
    const locales = getSiteLocales(site)
    const alternates = locales.length > 1 ? { alternates: { languages: getLanguageAlternates(site, path, { origin }) } } : {}

    return locales.map((locale) => ({
        url: getLocalizedUrl(site, path, { locale, origin }),
        ...options,
        ...alternates,
    })) satisfies MetadataRoute.Sitemap
}
