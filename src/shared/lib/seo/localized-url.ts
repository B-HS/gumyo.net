import { getSiteConfig, type SiteId } from '@shared/constants/site'
import { type Locale, LOCALES } from '@shared/i18n/locale'

export const getLocalizedPath = (site: SiteId, path: string, locale?: Locale) => {
    const { defaultLocale, localePathPrefix } = getSiteConfig(site)
    const prefix = localePathPrefix[locale ?? defaultLocale] ?? ''

    return path === '/' ? prefix || '/' : `${prefix}${path}`
}

export const getLocalizedPaths = (site: SiteId, paths: readonly string[]) => {
    const { localePathPrefix } = getSiteConfig(site)
    const locales = LOCALES.filter((locale) => localePathPrefix[locale] !== undefined)

    return paths.flatMap((path) => (locales.length === 0 ? [path] : locales.map((locale) => getLocalizedPath(site, path, locale))))
}
