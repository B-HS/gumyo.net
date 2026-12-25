import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { PortfolioSiteHeader } from '@widgets/portfolio/site-header/site-header.client'
import { createHomeJsonLd } from '@features/portfolio/json-ld/create-home-json-ld'
import { createHomeMetadata } from '@features/portfolio/page-metadata/create-home-metadata'
import { ProjectRow } from '@features/portfolio/project-row/project-row'
import { getProjects, getProjectsByKind, toProjectCard } from '@entities/portfolio/project/project'
import { PORTFOLIO_IMAGE } from '@shared/portfolio/constants/seo'
import { PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'

type HomePageProps = PageProps<'/sites/portfolio/[locale]'>

export const generateMetadata = async ({ params }: HomePageProps) => {
    const { locale } = await params
    if (!hasLocale(PORTFOLIO_LOCALES, locale)) return {}
    const t = await getTranslations('metadata')

    return createHomeMetadata(locale, t('description'))
}

const HomePage: FC<HomePageProps> = async ({ params }) => {
    const { locale } = await params
    if (!hasLocale(PORTFOLIO_LOCALES, locale)) notFound()
    const t = await getTranslations()

    return (
        <>
            <JsonLdScript
                graph={createHomeJsonLd({
                    projects: getProjects(),
                    locale,
                    description: t('metadata.description'),
                    ownerName: t('site.ownerName'),
                })}
            />
            <PortfolioSiteHeader />
            <main className='flex flex-1 flex-col justify-center gap-16 py-12 sm:gap-20 sm:py-16 md:gap-28 md:py-24'>
                <h1 className='sr-only'>{PORTFOLIO_IMAGE.alt}</h1>
                <ProjectRow label={t('home.product')} projects={getProjectsByKind('product').map((project) => toProjectCard(project, locale))} />
                <ProjectRow label={t('home.toy')} projects={getProjectsByKind('toy').map((project) => toProjectCard(project, locale))} />
            </main>
            <PageScrollTools goToTopLabel={t('ui.goToTop')} hasGoToTop={false} />
        </>
    )
}

export default HomePage
