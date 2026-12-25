import { OWNER, SITES } from '@shared/constants/site'
import { type Locale, LOCALES } from '@shared/i18n/locale'
import { createPersonNode, createWebApplicationNode, createWebPageNode, createWebSiteNode } from '@shared/lib/seo/json-ld-nodes'
import { getAbsoluteUrl, getLocalizedUrl } from '@shared/lib/seo/localized-url'
import type { JsonLdNode } from '@shared/lib/seo/serialize-json-ld'
import { APP_VERSION, AUTHOR_EMAIL, SHARE_IMAGE, SITE_UPDATED_AT } from '@shared/scan-cropper/constants/site'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'

const { name, origin } = SITES['scan-cropper']
const WEBSITE = { name, url: origin }
const APP_ID = `${origin}/#app`
const PERSON = { '@id': `${origin}/#person` }
const PRIMARY_IMAGE = { '@id': `${origin}/#primaryimage` }
const PUBLICATION_DATES = { datePublished: SITE_UPDATED_AT, dateModified: SITE_UPDATED_AT }

export const createScanCropperGraph = (locale: Locale): JsonLdNode[] => {
    const { hero, seo } = SCAN_CROPPER_CATALOGS[locale]
    const { title, description } = seo
    const pageUrl = getLocalizedUrl('scan-cropper', '/', { locale })
    const imageUrl = getAbsoluteUrl('scan-cropper', SHARE_IMAGE.url)

    return [
        createWebSiteNode({ ...WEBSITE, description, inLanguage: LOCALES, publisher: PERSON }),
        createWebPageNode({
            '@id': `${pageUrl}#webpage`,
            'url': pageUrl,
            'name': title,
            description,
            'website': WEBSITE,
            'about': { '@id': APP_ID },
            'primaryImageOfPage': PRIMARY_IMAGE,
            'inLanguage': locale,
            ...PUBLICATION_DATES,
        }),
        createWebApplicationNode({
            '@id': APP_ID,
            ...WEBSITE,
            'alternateName': title,
            description,
            'applicationCategory': 'UtilitiesApplication',
            'applicationSubCategory': 'Document Scanner',
            'operatingSystem': 'Any',
            'browserRequirements': 'Requires JavaScript and a modern browser with Canvas support.',
            'softwareVersion': APP_VERSION,
            'isAccessibleForFree': true,
            'inLanguage': LOCALES,
            'offers': { '@type': 'Offer', 'price': 0, 'priceCurrency': 'USD', 'availability': 'https://schema.org/InStock' },
            'featureList': [hero.feature1, hero.feature2, hero.feature3, seo.step1, seo.step2, seo.step3, seo.step4].map((feature) => feature.title),
            'screenshot': PRIMARY_IMAGE,
            'author': PERSON,
            'publisher': PERSON,
            ...PUBLICATION_DATES,
        }),
        createPersonNode({
            ...PERSON,
            name: OWNER.name,
            url: origin,
            email: `mailto:${AUTHOR_EMAIL}`,
            knowsAbout: ['Document scanning', 'Perspective correction', 'Browser-based image processing'],
        }),
        {
            '@type': 'ImageObject',
            ...PRIMARY_IMAGE,
            'url': imageUrl,
            'contentUrl': imageUrl,
            'width': SHARE_IMAGE.width,
            'height': SHARE_IMAGE.height,
            'caption': seo.ogAlt,
            'creator': PERSON,
        },
    ]
}
