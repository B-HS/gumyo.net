import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { LineClipFrame } from '@shared/ui/line-clip-frame'
import { LIST_ROW_HEIGHT } from '@shared/ui/list-row-height.constant'
import { LoadingRegion } from '@shared/ui/loading-region'

export type ListSkeletonProps = {
    label: string
    count?: number
    variant?: 'single' | 'double' | 'ledger' | 'user' | 'comment'
    hasLeading?: boolean
    hasTrailing?: boolean
    /** For `ledger`: keeps the rows 56px in a wide column, like the same prop of `LedgerRow`. */
    hasExcerptLine?: boolean
    /** For `ledger`: `false` narrows the date column to the date, like `LedgerRow` without `hasTime`. */
    hasTime?: boolean
    /** For `ledger`: keeps the 40px cell of the `action` at the end of the row. */
    hasAction?: boolean
    /** Same as the prop of `RowList`. */
    hasClosingLine?: boolean
    className?: string
}

const DEFAULT_COUNT = 6

const ROW_CLASS = {
    single: `items-center gap-2.5 px-3.5 ${LIST_ROW_HEIGHT.SINGLE}`,
    double: `items-center gap-2.5 px-3.5 ${LIST_ROW_HEIGHT.DOUBLE}`,
    ledger: 'items-center ps-3.5',
    user: `items-center gap-2.5 px-3.5 ${LIST_ROW_HEIGHT.DOUBLE}`,
    comment: 'items-start gap-3 p-4',
} as const

const TWO_LINES = (
    <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
        <Skeleton className='h-3 w-2/5 max-w-40' />
        <Skeleton className='h-2.5 w-3/5 max-w-80' />
    </div>
)

const ROW_CONTENT = {
    single: (
        <div className='min-w-0 flex-1'>
            <Skeleton className='h-3 w-3/5 max-w-96' />
        </div>
    ),
    double: TWO_LINES,
    user: TWO_LINES,
    comment: (
        <div className='flex min-w-0 flex-1 flex-col gap-2'>
            <div className='flex flex-col gap-1'>
                <div className='flex h-4.5 items-center'>
                    <Skeleton className='h-3 w-24' />
                </div>
                <div className='flex h-4 items-center'>
                    <Skeleton className='h-2.5 w-28' />
                </div>
            </div>
            <div className='flex h-5 items-center'>
                <Skeleton className='h-3 w-4/5 max-w-2xl' />
            </div>
        </div>
    ),
} as const

export const ListSkeleton: FC<ListSkeletonProps> = ({
    label,
    count = DEFAULT_COUNT,
    variant = 'single',
    hasLeading = false,
    hasTrailing = false,
    hasExcerptLine = false,
    hasTime = true,
    hasAction = false,
    hasClosingLine = true,
    className,
}) => {
    const isLedger = variant === 'ledger'
    const hasAvatar = variant === 'user' || variant === 'comment'
    const ledgerHeight = hasExcerptLine ? LIST_ROW_HEIGHT.DOUBLE : LIST_ROW_HEIGHT.LEDGER_SINGLE

    return (
        <LoadingRegion label={label} className={className}>
            <LineClipFrame data-slot='list-skeleton' className={cn('@container/ledger', hasClosingLine && 'border-b border-border')}>
                <div className='-mb-px flex flex-col bg-card'>
                    {Array.from({ length: count }, (_, index) => (
                        <div
                            key={index}
                            className={cn(
                                'flex min-w-0 border-b border-border',
                                ROW_CLASS[variant],
                                isLedger && ledgerHeight,
                                isLedger && !hasAction && 'pe-3.5',
                            )}>
                            {hasAvatar && <Skeleton className='size-8 shrink-0 rounded-[var(--sp-radius-control)]' />}
                            {hasLeading && !hasAvatar && !isLedger && <Skeleton className='size-3.5 shrink-0' />}
                            {isLedger ? (
                                <div
                                    className={cn(
                                        'grid min-w-0 flex-1 items-center gap-x-3 gap-y-1.5 @min-[48rem]/ledger:flex @min-[48rem]/ledger:gap-x-4',
                                        hasTime ? 'grid-cols-[minmax(0,1fr)_--spacing(28)]' : 'grid-cols-[minmax(0,1fr)_--spacing(20)]',
                                        hasExcerptLine && '@min-[48rem]/ledger:items-start',
                                    )}>
                                    <Skeleton className={cn('col-start-2 row-start-1 h-2.5 shrink-0', hasTime ? 'w-28' : 'w-20')} />
                                    <div
                                        className={cn(
                                            'col-start-2 row-start-2 flex justify-end @min-[48rem]/ledger:justify-start',
                                            hasLeading ? '@min-[48rem]/ledger:w-32' : '@min-[48rem]/ledger:hidden',
                                        )}>
                                        <Skeleton className='h-2.5 w-16' />
                                    </div>
                                    <div className='col-start-1 row-span-2 row-start-1 flex min-w-0 flex-col gap-1.5 @min-[48rem]/ledger:flex-1'>
                                        <Skeleton className='h-3.5 w-4/5 @min-[48rem]/ledger:max-w-96' />
                                        {hasExcerptLine && <Skeleton className='hidden h-3 w-4/5 max-w-xl @min-[48rem]/ledger:block' />}
                                    </div>
                                    {hasTrailing && (
                                        <div className='hidden w-28 shrink-0 @min-[48rem]/ledger:block'>
                                            <Skeleton className='h-2.5 w-16' />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                ROW_CONTENT[variant]
                            )}
                            {hasTrailing && !isLedger && <Skeleton className='h-2.5 w-16 shrink-0' />}
                            {hasAction && isLedger && <div className='w-10 shrink-0' />}
                        </div>
                    ))}
                </div>
            </LineClipFrame>
        </LoadingRegion>
    )
}
