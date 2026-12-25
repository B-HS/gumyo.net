import type { Project } from '@entities/portfolio/project/project.schema'
import { getOwnerReference, getWebsiteReference } from '@features/portfolio/json-ld/website'
import { OWNER } from '@shared/constants/site'
import { createCollectionPageNode, createPersonNode, createWebSiteNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { PORTFOLIO_TITLE } from '@shared/portfolio/constants/seo'
import { PORTFOLIO_LOCALES, type PortfolioLocale } from '@shared/portfolio/constants/site'

type HomeJsonLdInput = { projects: readonly Project[]; locale: PortfolioLocale; description: string; ownerName: string }

/**
 * Builds the structured data of the home page.
 * @param input.projects - projects in display order
 * @param input.ownerName - name of the owner in the language of the page
 */
export const createHomeJsonLd = ({ projects, locale, description, ownerName }: HomeJsonLdInput) => {
    const website = getWebsiteReference()
    const owner = getOwnerReference()
    const items = projects.map(({ slug, i18n }) => ({
        name: i18n[locale].title,
        url: getLocalizedUrl('portfolio', `/${slug}`, { locale, origin: website.url }),
    }))

    return [
        createWebSiteNode({ ...website, inLanguage: PORTFOLIO_LOCALES, publisher: owner }),
        createPersonNode({ ...owner, name: OWNER.name, alternateName: ownerName, url: OWNER.url }),
        createCollectionPageNode({
            url: getLocalizedUrl('portfolio', '/', { locale, origin: website.url }),
            name: PORTFOLIO_TITLE,
            website,
            description,
            inLanguage: locale,
            author: owner,
            items,
        }),
    ]
}
