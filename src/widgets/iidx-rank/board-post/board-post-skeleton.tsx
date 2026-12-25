import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export const BoardPostSkeleton: FC = () => {
    const t = useTranslations('board')

    return (
        <LoadingRegion label={t('postLoading')}>
            <div className='flex flex-col gap-4 border-b border-border bg-card p-4 sm:p-6'>
                <Skeleton className='h-7.5 w-full max-w-md' />
                <div className='flex items-center gap-3'>
                    <Skeleton className='size-8 shrink-0' />
                    <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                        <Skeleton className='h-3 w-24' />
                        <Skeleton className='h-2.5 w-28' />
                    </div>
                </div>
            </div>
            <div className='flex flex-col gap-3 border-b border-border bg-card p-4 sm:p-6'>
                <Skeleton className='h-3.5 w-full max-w-2xl' />
                <Skeleton className='h-3.5 w-full max-w-xl' />
                <Skeleton className='h-3.5 w-full max-w-lg' />
            </div>
        </LoadingRegion>
    )
}
