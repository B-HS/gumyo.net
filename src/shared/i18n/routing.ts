import { defineRouting } from 'next-intl/routing'
import { type Locale, LOCALES } from '@shared/i18n/locale'

type LocaleRoutingOptions = {
    defaultLocale: Locale
    locales?: readonly Locale[]
    localePrefix?: 'as-needed' | 'always'
    localeDetection?: boolean
    localeCookie?: boolean
    alternateLinks?: boolean
}

const SHARED_DEFAULT_LOCALE = 'ko'

export const createLocaleRouting = ({ locales = LOCALES, localePrefix = 'as-needed', ...options }: LocaleRoutingOptions) =>
    defineRouting({ ...options, locales, localePrefix })

export const routing = createLocaleRouting({ defaultLocale: SHARED_DEFAULT_LOCALE })
