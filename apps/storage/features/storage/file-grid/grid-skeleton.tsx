import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { ZOOM_GRID_SIZES } from '@shared/constant/storage'
import type { ZoomLevel } from '@shared/store/storage-store'
import { cn } from '@shared/util/utils'

const GRID_SKELETON_LABEL_WIDTHS = ['w-16', 'w-12', 'w-20'] as const

type GridSkeletonProps = {
    cellCount: number
    zoomLevel: ZoomLevel
}

const GridSkeleton: FC<GridSkeletonProps> = ({ cellCount, zoomLevel }) => {
    const zoom = ZOOM_GRID_SIZES[zoomLevel]

    return (
        <div className='grid ps-px pt-px' style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${zoom.minmax}, 1fr))` }}>
            {Array.from({ length: cellCount }, (_, index) => (
                <div
                    key={index}
                    aria-hidden='true'
                    className='-ms-px -mt-px flex min-w-0 flex-col items-center gap-2 border border-border bg-card p-3'>
                    <Skeleton className={cn('shrink-0', zoom.container)} />
                    <span className='flex w-full min-w-0 flex-col items-center gap-0.5'>
                        <Skeleton className={cn('h-3 max-w-full', GRID_SKELETON_LABEL_WIDTHS[index % GRID_SKELETON_LABEL_WIDTHS.length])} />
                        <Skeleton className='h-2.5 w-10 max-w-full' />
                    </span>
                </div>
            ))}
        </div>
    )
}

export { GridSkeleton }
