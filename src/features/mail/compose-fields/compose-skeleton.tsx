import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { LoadingRegion } from '@shared/ui/loading-region'

const FIELD_ROW_VALUE_WIDTHS = ['w-48', 'w-40', 'w-32', 'w-56']
const BODY_LINE_WIDTHS = ['w-3/4', 'w-2/3', 'w-1/2']

export type ComposeSkeletonProps = {
    fieldRowCount?: number
    className?: string
}

export const ComposeSkeleton: FC<ComposeSkeletonProps> = ({ fieldRowCount = FIELD_ROW_VALUE_WIDTHS.length, className }) => {
    const t = useTranslations('common')

    return (
        <LoadingRegion label={t('loading')} className={cn('flex flex-col', className)}>
            {FIELD_ROW_VALUE_WIDTHS.slice(0, fieldRowCount).map((width) => (
                <div
                    key={width}
                    aria-hidden='true'
                    className='grid h-9 shrink-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center border-b border-border'>
                    <div className='ps-4'>
                        <Skeleton className='h-3 w-10' />
                    </div>
                    <Skeleton className={cn('h-3', width)} />
                </div>
            ))}
            <div aria-hidden='true' className='h-9 shrink-0 border-b border-border bg-background' />
            <div aria-hidden='true' className='flex min-h-0 flex-1 flex-col gap-2 px-4 py-3'>
                {BODY_LINE_WIDTHS.map((width) => (
                    <Skeleton key={width} className={cn('h-3', width)} />
                ))}
            </div>
            <div
                aria-hidden='true'
                className='box-content h-sub-bar shrink-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]'
            />
        </LoadingRegion>
    )
}
