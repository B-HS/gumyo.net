import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

type AiSkeletonProps = {
    hasModelBar?: boolean
}

export const AiSkeleton: FC<AiSkeletonProps> = ({ hasModelBar = true }) => {
    const t = useTranslations('common')

    return (
        <LoadingRegion label={t('loading')} className='flex min-h-0 flex-1 flex-col'>
            {hasModelBar && (
                <div aria-hidden='true' className='flex h-9 shrink-0 items-stretch border-b border-border bg-background'>
                    <div className='flex min-w-0 flex-1 items-center ps-3'>
                        <Skeleton className='h-3 w-32' />
                    </div>
                    <div className='w-9 border-s border-border' />
                </div>
            )}
            <div aria-hidden='true' className='flex min-h-0 flex-1 flex-col items-center justify-center gap-2 bg-background p-6'>
                <Skeleton className='size-6' />
                <Skeleton className='h-3 w-48 max-w-full' />
                <Skeleton className='h-3 w-64 max-w-full' />
            </div>
            <div
                aria-hidden='true'
                className='flex shrink-0 flex-col gap-2 border-t border-border bg-card p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
                <Skeleton className='h-16 w-full' />
                <div className='flex justify-end'>
                    <Skeleton className='h-8 w-20' />
                </div>
            </div>
        </LoadingRegion>
    )
}
