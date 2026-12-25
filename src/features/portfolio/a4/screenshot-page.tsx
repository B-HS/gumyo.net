import Image from 'next/image'
import type { FC } from 'react'
import type { ProjectScreenshot } from '@entities/portfolio/project/project'
import type { Project } from '@entities/portfolio/project/project.schema'
import { A4Header } from '@features/portfolio/a4/a4-header'
import { A4Sheet } from '@features/portfolio/a4/a4-sheet'
import { cn } from '@sharpening/core/lib/cn'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

export type ScreenshotPageProps = { project: Project; locale: PortfolioLocale; screenshots: readonly ProjectScreenshot[] }

const MAX_SCREENSHOTS = 4

export const ScreenshotPage: FC<ScreenshotPageProps> = ({ project, locale, screenshots }) => {
    const shown = screenshots.slice(0, MAX_SCREENSHOTS)

    return (
        <A4Sheet slug={`${project.slug}-screenshots`} className='gap-4'>
            <A4Header project={project} locale={locale} />
            <div className={cn('grid min-h-0 flex-1 gap-3', shown.length > 1 && 'grid-cols-2 grid-rows-2 max-lg:not-print:grid-rows-none')}>
                {shown.map(({ publicPath }) => (
                    <div
                        key={publicPath}
                        className='relative size-full overflow-hidden border bg-muted max-lg:not-print:aspect-video max-lg:not-print:h-auto'>
                        <Image src={publicPath} alt={project.i18n[locale].title} fill unoptimized loading='eager' className='object-fill' />
                    </div>
                ))}
            </div>
        </A4Sheet>
    )
}
