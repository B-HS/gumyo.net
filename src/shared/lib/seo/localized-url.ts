import { getSiteConfig, type SiteId } from '@shared/constants/site'
import { type Locale, LOCALES } from '@shared/i18n/locale'

type UrlOptions = { origin?: string }

const ROOT_PATH = '/'
const UNMATCHED_LANGUAGE = 'x-default'

const toRootedPath = (path: string) => (path.startsWith(ROOT_PATH) ? path : `${ROOT_PATH}${path}`)

export const getSiteLocales = (site: SiteId) => {
    const { defaultLocale, localePathPrefix } = getSiteConfig(site)
    const locales = LOCALES.filter((locale) => localePathPrefix[locale] !== undefined)

    return locales.length > 0 ? locales : [defaultLocale]
}

export const getLocalizedPath = (site: SiteId, path: string, locale?: Locale) => {
    const { defaultLocale, localePathPrefix } = getSiteConfig(site)
    const prefix = localePathPrefix[locale ?? defaultLocale] ?? ''

    return path === ROOT_PATH ? prefix || ROOT_PATH : `${prefix}${toRootedPath(path)}`
}

export const getLocalizedPaths = (site: SiteId, paths: readonly string[]) =>
    paths.flatMap((path) => getSiteLocales(site).map((locale) => getLocalizedPath(site, path, locale)))

/**
 * Resolves a path against the site origin without adding a locale prefix. The root path has no trailing slash and a complete URL is returned as is.
 * @param pathOrUrl - path, or a complete URL. A missing slash at the start is added
 * @param options.origin - origin to use instead of the production one, such as the result of `getSiteOrigin`
 */
export const getAbsoluteUrl = (site: SiteId, pathOrUrl: string, { origin = getSiteConfig(site).origin }: UrlOptions = {}) => {
    if (pathOrUrl === ROOT_PATH) return origin
    return URL.canParse(pathOrUrl) ? pathOrUrl : `${origin}${toRootedPath(pathOrUrl)}`
}

export const getLocalizedUrl = (site: SiteId, path: string, { locale, origin }: UrlOptions & { locale?: Locale } = {}) =>
    getAbsoluteUrl(site, getLocalizedPath(site, path, locale), { origin })

/**
 * Builds hreflang alternates for every locale of the site plus `x-default`, which points to the default locale. A site with one locale gets an empty object.
 * @param path - unprefixed path starting with a slash, optionally with a query string
 */
export const getLanguageAlternates = (site: SiteId, path: string, options: UrlOptions = {}) => {
    const locales = getSiteLocales(site)
    if (locales.length === 1) return Object.fromEntries<string>([])

    return Object.fromEntries([
        ...locales.map((locale) => [locale, getLocalizedUrl(site, path, { ...options, locale })]),
        [UNMATCHED_LANGUAGE, getLocalizedUrl(site, path, options)],
    ])
}
