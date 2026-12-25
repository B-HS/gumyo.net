import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { ZOOM_STYLE } from '@features/storage/file-grid/zoom-level.constant'
import type { ZoomLevel } from '@features/storage/zoom-level/use-zoom-level'
import { LoadingRegion } from '@shared/ui/loading-region'

const NAME_WIDTHS = ['w-16', 'w-12', 'w-20'] as const

export type FileGridSkeletonProps = { zoomLevel: ZoomLevel; count: number }

export const FileGridSkeleton: FC<FileGridSkeletonProps> = ({ zoomLevel, count }) => {
    const t = useTranslations('ui')
    const zoom = ZOOM_STYLE[zoomLevel]

    return (
        <LoadingRegion label={t('loading')} className='p-3'>
            <div className={cn('grid ps-px pt-px', zoom.grid)}>
                {Array.from({ length: count }, (_, index) => (
                    <div key={index} className='-ms-px -mt-px flex min-w-0 flex-col items-center gap-2 border border-border bg-card p-3'>
                        <Skeleton className={cn('shrink-0', zoom.thumbnail)} />
                        <span className='flex w-full min-w-0 flex-col items-center gap-0.5'>
                            <Skeleton className={cn('h-3 max-w-full', NAME_WIDTHS[index % NAME_WIDTHS.length])} />
                            <Skeleton className='h-2.5 w-10 max-w-full' />
                        </span>
                    </div>
                ))}
            </div>
        </LoadingRegion>
    )
}
