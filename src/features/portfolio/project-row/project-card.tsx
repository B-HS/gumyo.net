import type { FC } from 'react'
import { Card } from '@sharpening/core/components/card'
import type { ProjectCardData } from '@entities/portfolio/project/project'
import { Link } from '@shared/portfolio/i18n/navigation'

type ProjectCardProps = Omit<ProjectCardData, 'slug'> & { href: string; readLabel: string }

export const ProjectCard: FC<ProjectCardProps> = ({ href, category, title, description, readLabel }) => (
    <Link href={href} aria-label={title} className='group/card block outline-none'>
        <Card className='size-60 justify-between p-5 transition-colors duration-150 ease-standard group-hover/card:bg-muted group-focus-visible/card:border-ring sm:size-70 sm:p-6 md:size-80'>
            <p className='self-end font-mono text-xs tracking-wider text-muted-foreground uppercase'>{category}</p>
            <div className='flex flex-col gap-3'>
                <h3 className='text-2xl leading-tight font-semibold tracking-tight sm:text-3xl md:text-4xl'>{title}</h3>
                <p className='line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed'>{description}</p>
                <p className='pt-3 font-mono text-xs tracking-wider text-muted-foreground uppercase sm:pt-4'>{readLabel} →</p>
            </div>
        </Card>
    </Link>
)
