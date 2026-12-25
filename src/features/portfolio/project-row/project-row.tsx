'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { Toggle } from '@sharpening/core/components/toggle'
import { ProjectCard } from '@features/portfolio/project-row/project-card'
import { useHorizontalWheel } from '@features/portfolio/project-row/use-horizontal-wheel'
import type { ProjectCardData } from '@entities/portfolio/project/project'
import { formatOrdinal } from '@shared/portfolio/lib/format-ordinal'

type ProjectRowProps = { label: string; projects: readonly ProjectCardData[] }

const CARD_ENTER_INTERVAL_MS = 50

export const ProjectRow: FC<ProjectRowProps> = ({ label, projects }) => {
    const scrollerRef = useRef<HTMLUListElement>(null)
    const [activeCategory, setActiveCategory] = useState<string | null>(null)

    const t = useTranslations('home')
    const titleId = useId()
    const categories = [...new Set(projects.map(({ category }) => category))]
    const shownProjects = activeCategory === null ? projects : projects.filter(({ category }) => category === activeCategory)
    const progress = useHorizontalWheel(scrollerRef, shownProjects.length)

    return (
        <section aria-labelledby={titleId} className='flex flex-col gap-3 md:gap-4'>
            <div className='flex flex-col gap-3 px-7 md:flex-row md:items-center md:justify-between md:gap-6'>
                <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
                    <h2 id={titleId} className='font-mono text-xs font-semibold tracking-[0.25em] uppercase md:text-sm'>
                        {label}
                    </h2>
                    <span className='font-mono text-xs text-muted-foreground tabular-nums'>{formatOrdinal(shownProjects.length)}</span>
                    <span aria-hidden='true' className='text-xs text-muted-foreground max-md:hidden'>
                        ·
                    </span>
                    <ul className='-mx-2 flex flex-wrap'>
                        {categories.map((category) => (
                            <li key={category} className='flex'>
                                <Toggle
                                    variant='default'
                                    size='sm'
                                    pressed={category === activeCategory}
                                    onPressedChange={(isPressed) => setActiveCategory(isPressed ? category : null)}
                                    className='px-2 font-mono tracking-wider uppercase'>
                                    {category}
                                </Toggle>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className='flex shrink-0 items-center gap-3'>
                    <span className='font-mono text-xs tracking-wider text-muted-foreground uppercase'>
                        <span className='pointer-coarse:hidden'>{t('scroll')} →</span>
                        <span className='hidden pointer-coarse:inline'>{t('swipe')} →</span>
                    </span>
                    <div aria-hidden='true' className='h-px w-16 bg-border sm:w-24'>
                        <div className='h-full bg-foreground' style={{ width: `${progress * 100}%` }} />
                    </div>
                </div>
            </div>
            <ul
                ref={scrollerRef}
                className='flex scroll-px-7 [scrollbar-width:none] gap-3 overflow-x-auto overflow-y-hidden px-7 sm:gap-4 pointer-coarse:snap-x pointer-coarse:snap-mandatory [&::-webkit-scrollbar]:hidden'>
                {shownProjects.map(({ slug, ...project }, index) => (
                    <li
                        key={slug}
                        className='shrink-0 animate-card-enter snap-start motion-reduce:animate-none'
                        style={{ animationDelay: `${index * CARD_ENTER_INTERVAL_MS}ms` }}>
                        <ProjectCard {...project} href={`/${slug}`} readLabel={t('read')} />
                    </li>
                ))}
            </ul>
        </section>
    )
}
