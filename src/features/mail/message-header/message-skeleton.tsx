import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { LoadingRegion } from '@shared/ui/loading-region'

export type MessageSkeletonProps = {
    className?: string
}

const BODY_LINE_WIDTHS = ['w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-full', 'w-2/3']

export const MessageSkeleton: FC<MessageSkeletonProps> = ({ className }) => {
    const t = useTranslations('common')

    return (
        <LoadingRegion label={t('loading')} className={cn('flex flex-col bg-card', className)}>
            <div aria-hidden='true' className='border-b border-border'>
                <div className='px-4 pt-4 pb-3'>
                    <Skeleton className='my-0.5 h-5 w-2/3' />
                </div>
                <div className='flex items-start gap-3 px-4 pb-3'>
                    <Skeleton className='size-8 shrink-0' />
                    <div className='flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5'>
                        <Skeleton className='h-3.5 w-40 max-w-full' />
                        <Skeleton className='h-3 w-56 max-w-full' />
                    </div>
                    <Skeleton className='h-3 w-24 shrink-0' />
                </div>
            </div>
            <div aria-hidden='true' className='flex flex-col gap-2.5 p-4'>
                {BODY_LINE_WIDTHS.map((width, index) => (
                    <Skeleton key={index} className={cn('h-3', width)} />
                ))}
            </div>
        </LoadingRegion>
    )
}
