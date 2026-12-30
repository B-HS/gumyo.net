import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { LoadingRegion } from '@shared/ui/loading-region'

const DEFAULT_SKELETON_ROW_COUNT = 5

type MessageRowSkeletonProps = {
    count?: number
    className?: string
}

export const MessageRowSkeleton: FC<MessageRowSkeletonProps> = ({ count = DEFAULT_SKELETON_ROW_COUNT, className }) => {
    const t = useTranslations('common')

    return (
        <LoadingRegion label={t('loading')} className={cn('flex flex-col bg-card', className)}>
            {Array.from({ length: count }, (_, index) => (
                <div key={index} aria-hidden='true' className='flex gap-3 border-b border-border py-2.5 ps-3 pe-3 last:border-b-0'>
                    <div className='flex h-5 w-4 shrink-0 items-center justify-center'>
                        <Skeleton className='size-1.5' />
                    </div>
                    <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                        <div className='flex h-5 items-center justify-between gap-2'>
                            <Skeleton className='h-3 w-32' />
                            <Skeleton className='h-3 w-10' />
                        </div>
                        <div className='flex h-4 items-center'>
                            <Skeleton className='h-3 w-48' />
                        </div>
                        <div className='flex h-4 items-center'>
                            <Skeleton className='h-3 w-64' />
                        </div>
                    </div>
                </div>
            ))}
        </LoadingRegion>
    )
}
