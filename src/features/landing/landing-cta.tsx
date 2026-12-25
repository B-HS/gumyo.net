import { useId, type FC, type ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type LandingCtaProps = { title: string; description: string; note?: string; actions: ReactNode; className?: string }

export const LandingCta: FC<LandingCtaProps> = ({ title, description, note, actions, className }) => {
    const titleId = useId()

    return (
        <section
            data-slot='landing-cta'
            aria-labelledby={titleId}
            className={cn('flex min-w-0 flex-col gap-3 bg-card p-4 sm:p-6 md:flex-row md:items-center md:justify-between', className)}>
            <div className='flex min-w-0 flex-col gap-1.5'>
                <Typography asChild variant='h3'>
                    <h2 id={titleId}>{title}</h2>
                </Typography>
                <Typography variant='body' className='text-muted-foreground'>
                    {description}
                </Typography>
                {note ? <p className='text-2xs text-muted-foreground'>{note}</p> : null}
            </div>
            <div className='flex shrink-0 flex-col gap-2 sm:flex-row'>{actions}</div>
        </section>
    )
}
