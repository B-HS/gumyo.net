import { defineRouting } from 'next-intl/routing'
import { type Locale, LOCALES } from '@shared/i18n/locale'

type LocaleRoutingOptions = { defaultLocale: Locale; localeDetection?: boolean; localeCookie?: boolean; alternateLinks?: boolean }

const SHARED_DEFAULT_LOCALE = 'ko'

export const createLocaleRouting = (options: LocaleRoutingOptions) => defineRouting({ ...options, locales: LOCALES, localePrefix: 'as-needed' })

export const routing = createLocaleRouting({ defaultLocale: SHARED_DEFAULT_LOCALE })
