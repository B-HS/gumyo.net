import type { FC, PropsWithChildren } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { Prose } from '@shared/ui/prose'

export type LegalDocumentProps = PropsWithChildren<{
    title: string
    titleId: string
    headingTag?: 'h1' | 'h2'
    description?: string
    dateLabel: string
    date: string
    dateTime: string
    className?: string
}>

const NUMERIC_DATE_PATTERN = /^[\d\s./-]+$/

export const LegalDocument: FC<LegalDocumentProps> = ({
    title,
    titleId,
    headingTag: HeadingTag = 'h1',
    description,
    dateLabel,
    date,
    dateTime,
    className,
    children,
}) => (
    <article data-slot='legal-document' aria-labelledby={titleId} className={cn('flex min-w-0 flex-1 flex-col bg-card', className)}>
        <header className='flex flex-col gap-4 border-b border-border p-4 sm:p-6'>
            <Typography asChild variant='display'>
                <HeadingTag id={titleId}>{title}</HeadingTag>
            </Typography>
            {description ? (
                <Typography variant='doc' className='text-muted-foreground'>
                    {description}
                </Typography>
            ) : null}
            <p className='flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground'>
                {dateLabel}
                <time dateTime={dateTime} className={cn('text-foreground tabular-nums', NUMERIC_DATE_PATTERN.test(date) && 'font-mono')}>
                    {date}
                </time>
            </p>
        </header>
        <Prose className='p-4 sm:p-6'>{children}</Prose>
    </article>
)
