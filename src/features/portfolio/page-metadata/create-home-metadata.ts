import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { PORTFOLIO_IMAGE, PORTFOLIO_TITLE } from '@shared/portfolio/constants/seo'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

/** Builds the metadata of the home page. The print page uses it as well, because it repeats the same projects and points to the home page. */
export const createHomeMetadata = (locale: PortfolioLocale, description: string) =>
    createPageMetadata('portfolio', { path: '/', locale, title: { absolute: PORTFOLIO_TITLE }, description, image: PORTFOLIO_IMAGE })
