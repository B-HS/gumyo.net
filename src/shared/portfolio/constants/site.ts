import type { Locale } from '@shared/i18n/locale'

export const PORTFOLIO_LOCALES = ['ko', 'ja'] as const satisfies readonly Locale[]

export type PortfolioLocale = (typeof PORTFOLIO_LOCALES)[number]

export const OWNER_GITHUB_URL = 'https://github.com/B-HS'
