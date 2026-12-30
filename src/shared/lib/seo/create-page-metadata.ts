import type { Metadata } from 'next'
import { getSiteConfig, type SiteId } from '@shared/constants/site'
import { type Locale, OPEN_GRAPH_LOCALE } from '@shared/i18n/locale'
import { getLanguageAlternates, getLocalizedUrl, getSiteLocales } from '@shared/lib/seo/localized-url'
import { getSiteOrigin } from '@shared/server/site-origin'

type OpenGraph = NonNullable<Metadata['openGraph']>
type ArticleField = 'type' | 'publishedTime' | 'modifiedTime' | 'authors' | 'section' | 'tags'
type ProfileField = 'type' | 'firstName' | 'lastName' | 'username'
type OpenGraphDetails = Pick<Extract<OpenGraph, { type: 'article' }>, ArticleField> | Pick<Extract<OpenGraph, { type: 'profile' }>, ProfileField>

export type SocialImage = { url: string; width?: number; height?: number; alt?: string; type?: string }

type PageMetadataInput = {
    path: string
    title: string | { absolute: string }
    description?: string
    locale?: Locale
    image?: SocialImage
    twitterCard?: 'summary' | 'summary_large_image'
    openGraph?: OpenGraphDetails
    robots?: Metadata['robots']
    types?: Record<string, string>
}

export const NO_INDEX_ROBOTS = { index: false, follow: false } as const satisfies Metadata['robots']

/** For a site that is not open to everyone. Search engines may not keep a copy or its pictures either. */
export const PRIVATE_SITE_ROBOTS = {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
} as const satisfies Metadata['robots']

export const NO_INDEX_FOLLOW_ROBOTS = { index: false, follow: true } as const satisfies Metadata['robots']

/**
 * Builds the metadata of one page. Next replaces `openGraph`, `twitter` and `alternates` of the layout as a whole, so every field is repeated here.
 * A missing description, image or robots value leaves its key out, because an `undefined` key would erase the layout value.
 * @param input.path - unprefixed path starting with a slash, optionally with a query string
 */
export const createPageMetadata = (
    site: SiteId,
    { path, title, description, locale, image, twitterCard, openGraph, robots, types }: PageMetadataInput,
) => {
    const { name, defaultLocale } = getSiteConfig(site)
    const pageLocale = locale ?? defaultLocale
    const otherLocales = getSiteLocales(site).filter((siteLocale) => siteLocale !== pageLocale)
    const hasOtherLocales = otherLocales.length > 0
    const origin = getSiteOrigin(site)
    const url = getLocalizedUrl(site, path, { locale, origin })
    const summary = description ? { description } : {}
    const social = { title: typeof title === 'string' ? title : title.absolute, ...summary, ...(image ? { images: [image] } : {}) }

    return {
        title,
        ...summary,
        alternates: {
            canonical: url,
            ...(hasOtherLocales ? { languages: getLanguageAlternates(site, path, { origin }) } : {}),
            ...(types ? { types } : {}),
        },
        ...(robots ? { robots } : {}),
        openGraph: {
            type: 'website',
            ...openGraph,
            ...social,
            url,
            siteName: name,
            locale: OPEN_GRAPH_LOCALE[pageLocale],
            ...(hasOtherLocales ? { alternateLocale: otherLocales.map((otherLocale) => OPEN_GRAPH_LOCALE[otherLocale]) } : {}),
        },
        twitter: { card: twitterCard ?? (image ? 'summary_large_image' : 'summary'), ...social },
    } satisfies Metadata
}
