import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export const CheckerRecordsSkeleton: FC = () => {
    const t = useTranslations('checker')

    return (
        <LoadingRegion label={t('loadingRecords')} className='grid gap-3'>
            <div className='h-8'>
                <Skeleton className='h-3 w-full bg-sidebar-accent' />
            </div>
            <div className='flex h-4 items-center justify-between gap-2'>
                <Skeleton className='h-3 w-24 bg-sidebar-accent' />
                <Skeleton className='h-3 w-16 bg-sidebar-accent' />
            </div>
            <Skeleton className='h-2 w-full bg-sidebar-accent' />
        </LoadingRegion>
    )
}
