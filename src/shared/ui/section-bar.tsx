import type { FC, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { CountText } from '@shared/ui/count-text'

export type SectionBarProps = {
    title: string
    titleId?: string
    headingTag?: 'h2' | 'h3' | 'p'
    eyebrow?: string
    count?: number
    countUnit?: string
    meta?: ReactNode
    description?: ReactNode
    isDescriptionKept?: boolean
    end?: ReactNode
    variant?: 'default' | 'rail'
    className?: string
}

export const SectionBar: FC<SectionBarProps> = ({
    title,
    titleId,
    headingTag: HeadingTag = 'h2',
    eyebrow,
    count,
    countUnit,
    meta,
    description,
    isDescriptionKept = false,
    end,
    variant = 'default',
    className,
}) => (
    <div
        data-slot='section-bar'
        className={cn(
            'flex h-9 shrink-0 items-stretch justify-between border-b border-border',
            variant === 'rail' ? 'bg-sidebar' : 'bg-card',
            className,
        )}>
        <div className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5'>
            {eyebrow ? (
                <Typography asChild variant='eyebrow' className='shrink-0 font-mono'>
                    <span>{eyebrow}</span>
                </Typography>
            ) : null}
            <HeadingTag id={titleId} className='min-w-0 truncate text-xs leading-normal font-semibold text-foreground'>
                {title}
            </HeadingTag>
            {count === undefined ? null : <CountText value={count} unit={countUnit} />}
            {meta}
            {description ? (
                <div
                    className={cn('min-w-0 shrink-99 truncate text-2xs leading-normal text-muted-foreground', !isDescriptionKept && 'max-sm:hidden')}>
                    {description}
                </div>
            ) : null}
        </div>
        {end ? <div className='flex shrink-0 items-stretch *:min-h-0'>{end}</div> : null}
    </div>
)
