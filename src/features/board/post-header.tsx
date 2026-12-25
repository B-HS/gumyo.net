import type { FC, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'

export type PostHeaderProps = {
    title: string
    titleId?: string
    titleTag?: 'h1' | 'h2'
    badges?: ReactNode
    author?: ReactNode
    facts?: ReactNode
    className?: string
    titleClassName?: string
    /** Reaches the row that holds both `author` and `facts`. */
    factsClassName?: string
}

/**
 * Head of a post. Each direct child of `facts` is one item: the header draws the dots between them and brings `CountText` and `Timestamp` to 12px.
 */
export const PostHeader: FC<PostHeaderProps> = ({
    title,
    titleId,
    titleTag: TitleTag = 'h1',
    badges,
    author,
    facts,
    className,
    titleClassName,
    factsClassName,
}) => (
    <header data-slot='post-header' className={cn('flex min-w-0 flex-col gap-4 bg-card p-4 sm:p-6', className)}>
        {badges ? <div className='flex min-w-0 flex-wrap items-center gap-2'>{badges}</div> : null}
        <Typography asChild variant='display' className={cn('min-w-0 wrap-anywhere', titleClassName)}>
            <TitleTag id={titleId}>{title}</TitleTag>
        </Typography>
        {author || facts ? (
            <div className={cn('flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3', factsClassName)}>
                {author}
                {facts ? (
                    <div
                        data-slot='post-facts'
                        className='flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground *:not-first:before:me-1.5 *:not-first:before:font-sans *:not-first:before:text-muted-foreground *:not-first:before:content-["·"/""] **:data-[slot=count-text]:text-xs **:data-[slot=timestamp]:text-xs **:data-[slot=timestamp]:text-foreground'>
                        {facts}
                    </div>
                ) : null}
            </div>
        ) : null}
    </header>
)
