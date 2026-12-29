import { type FC, Fragment } from 'react'
import { getProjects, getProjectsByKind, getProjectScreenshots } from '@entities/portfolio/project/project'
import { A4Page } from '@features/portfolio/a4/a4-page'
import { CoverPage } from '@features/portfolio/a4/cover-page'
import { ScreenshotPage } from '@features/portfolio/a4/screenshot-page'
import { AutoPrint } from '@features/portfolio/auto-print/auto-print.client'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

export type PrintDocumentProps = { locale: PortfolioLocale }

export const PrintDocument: FC<PrintDocumentProps> = ({ locale }) => (
    <main className='flex w-full flex-1 flex-col gap-6 py-6 sm:py-10 md:py-14 print:block print:p-0'>
        <AutoPrint />
        <CoverPage locale={locale} products={getProjectsByKind('product')} toys={getProjectsByKind('toy')} />
        {getProjects().map((project) => (
            <Fragment key={project.slug}>
                <ScreenshotPage project={project} locale={locale} screenshots={getProjectScreenshots(project)} />
                <A4Page project={project} locale={locale} badgeLoading='lazy' />
            </Fragment>
        ))}
    </main>
)
