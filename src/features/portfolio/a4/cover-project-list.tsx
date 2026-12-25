import { type FC, useId } from 'react'
import type { Project } from '@entities/portfolio/project/project.schema'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'
import { formatOrdinal } from '@shared/portfolio/lib/format-ordinal'

export type CoverProjectListProps = { title: string; projects: readonly Project[]; locale: PortfolioLocale }

export const CoverProjectList: FC<CoverProjectListProps> = ({ title, projects, locale }) => {
    const titleId = useId()

    return (
        <section aria-labelledby={titleId} className='flex min-w-0 flex-col gap-2'>
            <div className='flex items-baseline gap-3 border-b pb-1.5 font-mono text-xs'>
                <h2 id={titleId} className='tracking-[0.25em] uppercase'>
                    {title}
                </h2>
                <span className='text-muted-foreground tabular-nums'>{formatOrdinal(projects.length)}</span>
            </div>
            <ol className='flex flex-col gap-1'>
                {projects.map(({ slug, i18n }, index) => (
                    <li key={slug} className='flex items-baseline gap-2.5'>
                        <span className='shrink-0 font-mono text-xs text-muted-foreground tabular-nums'>{formatOrdinal(index + 1)}</span>
                        <span className='min-w-0'>
                            <span className='font-medium'>{i18n[locale].title}</span>
                            <span className='text-muted-foreground'> — {i18n[locale].subtitle}</span>
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    )
}
