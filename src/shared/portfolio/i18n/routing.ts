import { SITES } from '@shared/constants/site'
import { createLocaleRouting } from '@shared/i18n/routing'
import { PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'

export const portfolioRouting = createLocaleRouting({
    defaultLocale: SITES.portfolio.defaultLocale,
    locales: PORTFOLIO_LOCALES,
    localePrefix: 'always',
})
