import { SITES } from '@shared/constants/site'
import type { Locale } from '@shared/i18n/locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'

export const getLocaleSwitchPath = (pathname: string, locale: Locale, nextLocale: Locale) => {
    const prefix: string = SITES['scan-cropper'].localePathPrefix[locale]
    const hasPrefix = prefix !== '' && (pathname === prefix || pathname.startsWith(`${prefix}/`))

    return getLocalizedPath('scan-cropper', hasPrefix ? pathname.slice(prefix.length) || '/' : pathname, nextLocale)
}
