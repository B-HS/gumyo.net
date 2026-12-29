import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoTime } from '@features/memo/memo-time/memo-time'

type HistoryRowProps = {
    title: string
    description: string
    time: string
    today: string
    /** Without it the row only tells what was done. */
    href?: string
    isSelected?: boolean
    trailing?: ReactNode
}

const CONTENT_CLASS = 'flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3.5'

/** One line of the history of a memo, 56px high. */
export const HistoryRow: FC<HistoryRowProps> = ({ title, description, time, today, href, isSelected = false, trailing }) => {
    const content = (
        <>
            <span className='flex items-center gap-2'>
                <span className={cn('min-w-0 flex-1 truncate text-xs leading-normal font-medium', href === undefined && 'text-muted-foreground')}>
                    {title}
                </span>
                <MemoTime value={time} today={today} isTimeOnly />
            </span>
            <span className='flex items-center gap-2 text-2xs leading-normal text-muted-foreground'>
                <span className='min-w-0 flex-1 truncate'>{description}</span>
                {trailing}
            </span>
        </>
    )

    return href === undefined ? (
        <div className={CONTENT_CLASS}>{content}</div>
    ) : (
        <MemoLink
            href={href}
            aria-current={isSelected ? 'true' : undefined}
            className={cn(
                CONTENT_CLASS,
                'transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                isSelected ? 'bg-foreground/8' : 'hover:bg-muted/60',
            )}>
            {content}
        </MemoLink>
    )
}
