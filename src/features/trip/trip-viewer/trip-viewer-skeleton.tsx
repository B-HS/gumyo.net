import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export type TripViewerSkeletonProps = { label: string }

const TABS = [0, 1, 2]
const DAYS = [0, 1, 2, 3, 4]
const ROWS = [0, 1, 2, 3, 4, 5]
const SIDEBAR_BLOCKS = [0, 1, 2, 3]

export const TripViewerSkeleton: FC<TripViewerSkeletonProps> = ({ label }) => (
    <LoadingRegion label={label} className='flex flex-1 flex-col'>
        <div className='flex h-9 shrink-0 items-stretch overflow-hidden border-b border-border bg-muted/35'>
            {TABS.map((tab) => (
                <div key={tab} className='flex shrink-0 items-center border-e border-border px-3.5'>
                    <Skeleton className='h-3 w-14' />
                </div>
            ))}
        </div>
        <div className='grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem]'>
            <div className='flex min-w-0 flex-col border-border lg:border-e'>
                <div className='flex gap-px overflow-hidden border-b border-border bg-border'>
                    {DAYS.map((day) => (
                        <div key={day} className='flex h-20 min-w-24 flex-1 flex-col justify-center gap-2 bg-background px-3'>
                            <Skeleton className='h-3 w-10' />
                            <Skeleton className='h-4 w-14' />
                        </div>
                    ))}
                </div>
                {ROWS.map((row) => (
                    <div key={row} className='flex h-20 flex-col justify-center gap-2 border-b border-border bg-card px-3'>
                        <Skeleton className='h-4 w-64 max-w-full' />
                        <Skeleton className='h-3 w-40' />
                    </div>
                ))}
            </div>
            <div className='flex flex-col gap-4 bg-sidebar p-3.5'>
                {SIDEBAR_BLOCKS.map((block) => (
                    <Skeleton key={block} className='h-16 w-full' />
                ))}
            </div>
        </div>
    </LoadingRegion>
)
