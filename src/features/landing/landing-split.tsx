import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type LandingSplitProps = {
    start: ReactNode
    children: ReactNode
    ratio?: 'rail' | 'wide'
    isSplitFromMedium?: boolean
    className?: string
}

const SPLIT_CLASS = {
    rail: {
        root: 'xl:grid xl:grid-cols-[calc(var(--sp-dim-sidebar-width)_+_var(--sp-dim-bar-cell-width))_minmax(0,1fr)]',
        start: 'xl:border-e xl:border-b-0',
    },
    wide: { root: 'lg:grid lg:grid-cols-[1.06fr_0.94fr]', start: 'lg:border-e lg:border-b-0' },
} as const

const MEDIUM_SPLIT_CLASS = { root: 'md:grid md:grid-cols-2', start: 'md:border-e md:border-b-0' } as const

export const LandingSplit: FC<LandingSplitProps> = ({ start, children, ratio = 'rail', isSplitFromMedium = false, className }) => (
    <div
        data-slot='landing-split'
        className={cn('flex min-w-0 flex-col', isSplitFromMedium && MEDIUM_SPLIT_CLASS.root, SPLIT_CLASS[ratio].root, className)}>
        <div
            className={cn(
                'flex min-w-0 flex-col justify-between border-b border-border bg-card',
                isSplitFromMedium && MEDIUM_SPLIT_CLASS.start,
                SPLIT_CLASS[ratio].start,
            )}>
            {start}
        </div>
        <div className='flex min-w-0 flex-1 flex-col'>{children}</div>
    </div>
)
