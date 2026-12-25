import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getProjectPeriod } from '@entities/portfolio/project/get-project-period'
import type { Project } from '@entities/portfolio/project/project.schema'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

type A4HeaderProps = { project: Project; locale: PortfolioLocale }

export const A4Header: FC<A4HeaderProps> = ({ project, locale }) => {
    const t = useTranslations()
    const { title, subtitle } = project.i18n[locale]
    const period = getProjectPeriod(project, t('project.ongoing'))
    const facts = [project.category, t(`projectStatus.${project.status}`), ...(period ? [period] : [])]

    return (
        <header className='flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between'>
            <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                <ul className='flex flex-wrap items-center gap-y-1 font-mono text-xs tracking-wider text-muted-foreground uppercase tabular-nums'>
                    {facts.map((fact, index) => (
                        <li key={fact}>
                            {index > 0 ? (
                                <span aria-hidden='true' className='px-2'>
                                    ·
                                </span>
                            ) : null}
                            {fact}
                        </li>
                    ))}
                </ul>
                <div className='flex flex-wrap items-baseline gap-x-3 gap-y-1'>
                    <h1 className='text-3xl leading-none font-semibold tracking-tight'>{title}</h1>
                    <p className='text-sm text-muted-foreground'>{subtitle}</p>
                </div>
            </div>
            {project.links.length > 0 ? (
                <ul className='flex shrink-0 flex-col gap-0.5 font-mono text-xs tracking-wider uppercase sm:items-end'>
                    {project.links.map(({ kind, label, href }) => (
                        <li key={href}>
                            <a
                                href={href}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='text-muted-foreground underline decoration-border underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground'>
                                {t(`projectLink.${kind}`)} ↗ {label}
                            </a>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className='shrink-0 text-xs text-muted-foreground sm:self-end'>{t('project.private')}</p>
            )}
        </header>
    )
}
