import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export const UserPageSkeleton: FC = () => {
    const t = useTranslations('profile')

    return (
        <LoadingRegion label={t('loading')}>
            <div className='flex min-h-16 items-center gap-3 border-b border-border bg-card px-3.5 py-2.5'>
                <Skeleton className='size-10 shrink-0 rounded-[var(--sp-radius-control)]' />
                <div className='grid min-w-0 flex-1 gap-1.5'>
                    <Skeleton className='h-4 w-32 max-w-full' />
                    <Skeleton className='h-3 w-20 max-w-full' />
                </div>
                <Skeleton className='h-7 w-20 shrink-0' />
            </div>
            <div className='flex h-9 items-center gap-7 border-b border-border bg-muted/35 px-3.5'>
                <Skeleton className='h-3 w-8' />
                <Skeleton className='h-3 w-16' />
            </div>
            <div className='grid gap-4 p-3.5'>
                <Skeleton className='h-4 w-32' />
                <Skeleton className='h-24 w-full' />
            </div>
        </LoadingRegion>
    )
}
