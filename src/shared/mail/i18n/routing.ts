import { SITES } from '@shared/constants/site'
import { createLocaleRouting } from '@shared/i18n/routing'
import { getSiteLocales } from '@shared/lib/seo/localized-url'

export const mailRouting = createLocaleRouting({
    defaultLocale: SITES.mail.defaultLocale,
    locales: getSiteLocales('mail'),
    localePrefix: 'always',
})
