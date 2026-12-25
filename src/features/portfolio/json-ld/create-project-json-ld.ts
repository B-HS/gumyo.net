import { getProjectSummary } from '@entities/portfolio/project/get-project-summary'
import { getProjectScreenshots } from '@entities/portfolio/project/project'
import type { Project } from '@entities/portfolio/project/project.schema'
import { getOwnerReference, getWebsiteReference } from '@features/portfolio/json-ld/website'
import { OWNER } from '@shared/constants/site'
import { createBreadcrumbNode, createPersonNode, createWebPageNode } from '@shared/lib/seo/json-ld-nodes'
import { getAbsoluteUrl, getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { PORTFOLIO_TITLE } from '@shared/portfolio/constants/seo'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

/** Builds the structured data of a project page. It only holds what the page shows. */
export const createProjectJsonLd = (project: Project, locale: PortfolioLocale) => {
    const website = getWebsiteReference()
    const { url: origin } = website
    const url = getLocalizedUrl('portfolio', `/${project.slug}`, { locale, origin })
    const { title, description } = getProjectSummary(project, locale)
    const { title: name } = project.i18n[locale]

    return [
        createWebPageNode({
            url,
            name: title,
            website,
            description,
            inLanguage: locale,
            mainEntity: {
                '@type': 'CreativeWork',
                '@id': `${url}#project`,
                name,
                description,
                'image': getProjectScreenshots(project).map(({ publicPath }) => getAbsoluteUrl('portfolio', publicPath, { origin })),
                'author': createPersonNode({ ...getOwnerReference(), name: OWNER.name, url: OWNER.url }),
                ...(project.stack.length > 0 ? { keywords: project.stack } : {}),
            },
        }),
        createBreadcrumbNode({
            items: [
                { name: PORTFOLIO_TITLE, url: getLocalizedUrl('portfolio', '/', { locale, origin }) },
                { name, url },
            ],
        }),
    ]
}
