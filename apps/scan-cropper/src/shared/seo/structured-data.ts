import { LOCALES, type Locale } from '@shared/i18n/locale'
import { MESSAGES } from '@shared/i18n/messages'
import {
    APP_VERSION,
    AUTHOR_EMAIL,
    AUTHOR_NAME,
    LOCALE_URL,
    OG_IMAGE_HEIGHT,
    OG_IMAGE_PATH,
    OG_IMAGE_WIDTH,
    SITE_NAME,
    SITE_UPDATED_AT,
    SITE_URL,
} from '@shared/seo/site'

export const buildStructuredData = (locale: Locale) => {
    const messages = MESSAGES[locale]
    const pageUrl = LOCALE_URL[locale]
    const imageUrl = `${SITE_URL}${OG_IMAGE_PATH}`

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: SITE_URL,
                name: SITE_NAME,
                description: messages['seo.description'],
                inLanguage: LOCALES,
                publisher: { '@id': `${SITE_URL}/#person` },
            },
            {
                '@type': 'WebPage',
                '@id': `${pageUrl}#webpage`,
                url: pageUrl,
                name: messages['seo.title'],
                description: messages['seo.description'],
                isPartOf: { '@id': `${SITE_URL}/#website` },
                about: { '@id': `${SITE_URL}/#app` },
                primaryImageOfPage: { '@id': `${SITE_URL}/#primaryimage` },
                inLanguage: locale,
                datePublished: SITE_UPDATED_AT,
                dateModified: SITE_UPDATED_AT,
            },
            {
                '@type': 'WebApplication',
                '@id': `${SITE_URL}/#app`,
                name: SITE_NAME,
                alternateName: messages['seo.title'],
                url: SITE_URL,
                description: messages['seo.description'],
                applicationCategory: 'UtilitiesApplication',
                applicationSubCategory: 'Document Scanner',
                operatingSystem: 'Any',
                browserRequirements: 'Requires JavaScript and a modern browser with Canvas support.',
                softwareVersion: APP_VERSION,
                isAccessibleForFree: true,
                inLanguage: LOCALES,
                offers: {
                    '@type': 'Offer',
                    price: 0,
                    priceCurrency: 'USD',
                    availability: 'https://schema.org/InStock',
                },
                featureList: [
                    messages['hero.feature1.title'],
                    messages['hero.feature2.title'],
                    messages['hero.feature3.title'],
                    messages['seo.step1.title'],
                    messages['seo.step2.title'],
                    messages['seo.step3.title'],
                    messages['seo.step4.title'],
                ],
                screenshot: { '@id': `${SITE_URL}/#primaryimage` },
                author: { '@id': `${SITE_URL}/#person` },
                publisher: { '@id': `${SITE_URL}/#person` },
                datePublished: SITE_UPDATED_AT,
                dateModified: SITE_UPDATED_AT,
            },
            {
                '@type': 'Person',
                '@id': `${SITE_URL}/#person`,
                name: AUTHOR_NAME,
                url: SITE_URL,
                email: `mailto:${AUTHOR_EMAIL}`,
                knowsAbout: ['Document scanning', 'Perspective correction', 'Browser-based image processing'],
            },
            {
                '@type': 'ImageObject',
                '@id': `${SITE_URL}/#primaryimage`,
                url: imageUrl,
                contentUrl: imageUrl,
                width: OG_IMAGE_WIDTH,
                height: OG_IMAGE_HEIGHT,
                caption: messages['seo.ogAlt'],
                creator: { '@id': `${SITE_URL}/#person` },
            },
        ],
    }
}
