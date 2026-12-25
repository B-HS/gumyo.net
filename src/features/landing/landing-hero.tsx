import type { FC, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type LandingHeroProps = {
    title: ReactNode
    eyebrow?: string
    tagline?: ReactNode
    description: ReactNode
    actions?: ReactNode
    className?: string
}

export const LandingHero: FC<LandingHeroProps> = ({ title, eyebrow, tagline, description, actions, className }) => (
    <section data-slot='landing-hero' className={cn('flex min-w-0 flex-col gap-3 bg-card p-4 sm:p-6', className)}>
        {eyebrow ? (
            <Typography variant='eyebrow' className='font-mono'>
                {eyebrow}
            </Typography>
        ) : null}
        <div className='flex min-w-0 flex-col gap-1.5'>
            {typeof title === 'string' ? <Typography variant='display'>{title}</Typography> : title}
            {tagline ? <p className='text-sm leading-relaxed text-foreground'>{tagline}</p> : null}
        </div>
        <Typography variant='body' className='text-muted-foreground'>
            {description}
        </Typography>
        {actions ? <div className='mt-1 flex flex-col gap-2 sm:flex-row sm:flex-wrap'>{actions}</div> : null}
    </section>
)
