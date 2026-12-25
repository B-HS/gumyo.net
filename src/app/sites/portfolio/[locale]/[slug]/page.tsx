import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { generateMetadata as generateNotFoundMetadata } from '@app/sites/portfolio/[locale]/not-found'
import { PortfolioSiteHeader } from '@widgets/portfolio/site-header/site-header.client'
import { A4Page } from '@features/portfolio/a4/a4-page'
import { createProjectJsonLd } from '@features/portfolio/json-ld/create-project-json-ld'
import { ProjectNav } from '@features/portfolio/project-nav/project-nav'
import { ScreenshotCarousel } from '@features/portfolio/screenshot-carousel/screenshot-carousel'
import { getProjectSummary } from '@entities/portfolio/project/get-project-summary'
import { getProject, getProjectScreenshots } from '@entities/portfolio/project/project'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'

type ProjectPageProps = PageProps<'/sites/portfolio/[locale]/[slug]'>

export const generateMetadata = async ({ params }: ProjectPageProps) => {
    const { locale, slug } = await params
    const project = getProject(slug)
    if (!hasLocale(PORTFOLIO_LOCALES, locale)) return {}
    if (!project) return generateNotFoundMetadata()
    const { title, description } = getProjectSummary(project, locale)
    const [{ publicPath, width, height }] = getProjectScreenshots(project)

    return createPageMetadata('portfolio', {
        path: `/${slug}`,
        locale,
        title,
        description,
        image: { url: publicPath, width, height, alt: title },
        openGraph: { type: 'article' },
    })
}

const ProjectPage: FC<ProjectPageProps> = async ({ params }) => {
    const { locale, slug } = await params
    const project = getProject(slug)
    if (!hasLocale(PORTFOLIO_LOCALES, locale) || !project) notFound()
    const { name, title } = getProjectSummary(project, locale)
    const t = await getTranslations('ui')

    return (
        <div id='top' className='flex flex-1 flex-col'>
            <JsonLdScript graph={createProjectJsonLd(project, locale)} />
            <PortfolioSiteHeader />
            <main className='mx-auto flex w-full max-w-[1123px] flex-1 flex-col gap-6 py-6 sm:py-10 md:py-14 print:max-w-none print:gap-0 print:py-0'>
                <ProjectNav>
                    <span>{name}</span>
                </ProjectNav>
                <ScreenshotCarousel screenshots={getProjectScreenshots(project)} alt={title} />
                <A4Page project={project} locale={locale} />
                <ProjectNav />
            </main>
            <PageScrollTools goToTopLabel={t('goToTop')} hasGoToTop={false} />
        </div>
    )
}

export default ProjectPage
