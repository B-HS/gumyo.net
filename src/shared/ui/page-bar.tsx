import type { FC, PropsWithChildren, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_TRACK } from '@shared/constants/site-track'

export type PageBarProps = PropsWithChildren<{
    title?: string
    titleTag?: 'h1' | 'h2' | 'p'
    eyebrow?: string
    lead?: ReactNode
    count?: ReactNode
    description?: ReactNode
    end?: ReactNode
    isSticky?: boolean
    /** Shows `children` below 768px too, where a bar without a `title` leaves them out. */
    isContentKept?: boolean
    className?: string
}>

export const PageBar: FC<PageBarProps> = ({
    title,
    titleTag: TitleTag = 'h1',
    eyebrow,
    lead,
    count,
    description,
    end,
    isSticky = false,
    isContentKept = false,
    className,
    children,
}) => (
    <div
        data-slot='page-bar'
        data-sticky-chrome={isSticky ? 'header' : undefined}
        className={cn(
            'flex h-sub-bar shrink-0 items-stretch justify-between border-b border-border bg-card print:hidden',
            isSticky && 'sticky top-0 z-30 md:static',
            className,
        )}>
        <div className='flex min-w-0 flex-1 items-stretch'>
            {eyebrow ? (
                <div data-slot='page-bar-eyebrow' className={cn('flex shrink-0 items-center border-e border-border px-3.5', SITE_TRACK.RAIL)}>
                    <Typography asChild variant='eyebrow' className='truncate font-mono'>
                        <span>{eyebrow}</span>
                    </Typography>
                </div>
            ) : null}
            {lead}
            <div
                data-slot='page-bar-content'
                className={cn('flex min-w-0 flex-1 items-center gap-3 px-3.5', !title && !isContentKept && 'max-md:hidden')}>
                {title ? <TitleTag className='min-w-0 truncate text-xs leading-normal font-semibold text-foreground'>{title}</TitleTag> : null}
                {count}
                {description ? (
                    <div className='min-w-0 shrink-99 truncate text-2xs leading-normal text-muted-foreground max-md:hidden'>{description}</div>
                ) : null}
                {children}
            </div>
        </div>
        {end ? (
            <div data-slot='page-bar-end' className='flex shrink-0 items-stretch'>
                {end}
            </div>
        ) : null}
    </div>
)
