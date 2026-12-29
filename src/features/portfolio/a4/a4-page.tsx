import { useTranslations } from 'next-intl'
import Image from 'next/image'
import type { ComponentProps, FC } from 'react'
import { A4Header } from '@features/portfolio/a4/a4-header'
import { A4Section } from '@features/portfolio/a4/a4-section'
import { A4Sheet } from '@features/portfolio/a4/a4-sheet'
import { InlineCodeText } from '@features/portfolio/a4/inline-code-text'
import { NumberedList } from '@features/portfolio/a4/numbered-list'
import { getStackBadge } from '@entities/portfolio/project/get-stack-badge'
import type { Project } from '@entities/portfolio/project/project.schema'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

type A4PageProps = { project: Project; locale: PortfolioLocale; badgeLoading?: ComponentProps<typeof Image>['loading'] }

export const A4Page: FC<A4PageProps> = ({ project, locale, badgeLoading = 'eager' }) => {
    const t = useTranslations('project')
    const { tagline, why, pride, highlights, roles, notes } = project.i18n[locale]

    return (
        <A4Sheet slug={project.slug} className='gap-3'>
            <A4Header project={project} locale={locale} />

            <p className='text-base leading-relaxed whitespace-pre-line'>
                <InlineCodeText text={tagline} />
            </p>

            {project.stack.length > 0 ? (
                <A4Section title={t('stack')}>
                    <ul className='flex flex-wrap gap-1.5'>
                        {project.stack.map((name) => (
                            <li key={name}>
                                <Image {...getStackBadge(name)} alt={name} unoptimized loading={badgeLoading} className='h-4.5 w-auto' />
                            </li>
                        ))}
                    </ul>
                </A4Section>
            ) : null}

            <div className='grid grid-cols-1 gap-x-6 gap-y-4 text-sm leading-relaxed sm:grid-cols-2 print:leading-[1.55]'>
                <A4Section title={t('why')}>
                    <p className='whitespace-pre-line'>
                        <InlineCodeText text={why} />
                    </p>
                </A4Section>
                <A4Section title={t('pride')}>
                    <p className='whitespace-pre-line'>
                        <InlineCodeText text={pride} />
                    </p>
                </A4Section>
                <A4Section title={t('highlights')}>
                    <NumberedList items={highlights} />
                </A4Section>
                {roles ? (
                    <A4Section title={t('roles')}>
                        <NumberedList items={roles} />
                    </A4Section>
                ) : null}
                {notes.length > 0 ? (
                    <A4Section title={t('notes')} className='border-t border-border pt-3 sm:col-span-2'>
                        <ul className='flex flex-col gap-0.5 text-muted-foreground'>
                            {notes.map((note) => (
                                <li key={note} className='flex gap-2'>
                                    <span aria-hidden='true' className='shrink-0'>
                                        ·
                                    </span>
                                    <span className='min-w-0'>
                                        <InlineCodeText text={note} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </A4Section>
                ) : null}
            </div>
        </A4Sheet>
    )
}
