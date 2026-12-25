import { defineRouting } from 'next-intl/routing'
import { SITES } from '@shared/constants/site'
import { type Locale, LOCALES } from '@shared/i18n/locale'

type LocaleRoutingOptions = { defaultLocale: Locale; localeDetection?: boolean; localeCookie?: boolean; alternateLinks?: boolean }

export const createLocaleRouting = (options: LocaleRoutingOptions) => defineRouting({ ...options, locales: LOCALES, localePrefix: 'as-needed' })

export const routing = createLocaleRouting({ defaultLocale: SITES.trip.defaultLocale })
