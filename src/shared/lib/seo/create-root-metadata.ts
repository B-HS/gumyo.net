import type { Metadata } from 'next'
import { getSiteConfig, OWNER, type SiteId } from '@shared/constants/site'
import { type Locale, OPEN_GRAPH_LOCALE } from '@shared/i18n/locale'
import type { SocialImage } from '@shared/lib/seo/create-page-metadata'
import { getSiteOrigin } from '@shared/server/site-origin'

type RootMetadataInput = { title?: string; description?: string; locale?: Locale; image?: SocialImage; overrides?: Metadata }

const INDEXABLE_ROBOTS = {
    index: true,
    follow: true,
    googleBot: { 'index': true, 'follow': true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
} as const satisfies Metadata['robots']

export const createRootMetadata = (site: SiteId, { title, description, locale, image, overrides }: RootMetadataInput = {}): Metadata => {
    const { name, defaultLocale } = getSiteConfig(site)
    const summary = { title: title ?? name, ...(description ? { description } : {}) }
    const social = { ...summary, ...(image ? { images: [image] } : {}) }

    return {
        ...summary,
        metadataBase: new URL(getSiteOrigin(site)),
        title: { default: summary.title, template: `%s | ${name}` },
        applicationName: name,
        authors: [OWNER],
        creator: OWNER.name,
        publisher: OWNER.name,
        robots: INDEXABLE_ROBOTS,
        icons: { icon: '/favicon.ico' },
        openGraph: { ...social, type: 'website', siteName: name, locale: OPEN_GRAPH_LOCALE[locale ?? defaultLocale] },
        twitter: { ...social, card: image ? 'summary_large_image' : 'summary' },
        ...overrides,
    }
}
