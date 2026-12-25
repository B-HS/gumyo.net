import { getSiteConfig } from '@shared/constants/site'
import type { Locale } from '@shared/i18n/locale'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'

export const getWebSiteReference = (locale: Locale) => ({
    url: getLocalizedUrl('iidx-rank', '/', { locale }),
    name: getSiteConfig('iidx-rank').name,
})
