import 'server-only'
import { hasLocale } from 'next-intl'
import { headers } from 'next/headers'
import { getSiteConfig, type SiteId } from '@shared/constants/site'
import { LOCALE_REQUEST_HEADER, LOCALES } from '@shared/i18n/locale'

/** The language that the proxy has read from the cookie of a site, or the default one of the site. */
export const getRequestLocale = async (site: SiteId) => {
    const locale = (await headers()).get(LOCALE_REQUEST_HEADER)
    return hasLocale(LOCALES, locale) ? locale : getSiteConfig(site).defaultLocale
}
