import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'

const SIDEBAR_BLOCK_COUNT = 4
const DAY_TAB_COUNT = 5
const TIMELINE_ROW_COUNT = 6

const range = (length: number) => Array.from({ length }, (_, index) => index)

export const TripViewerSkeleton: FC = () => (
    <div className='flex w-full flex-1 flex-col gap-px bg-seam'>
        <div className='flex h-header-mobile items-center bg-background px-3 md:h-header'>
            <Skeleton className='h-4 w-48' />
        </div>
        <div className='flex h-sub-bar items-center bg-background px-3'>
            <Skeleton className='h-3 w-56' />
        </div>
        <div className='grid flex-1 gap-px bg-seam lg:grid-cols-[minmax(0,1fr)_20rem]'>
            <div className='flex min-w-0 flex-col gap-px bg-seam'>
                <div className='flex gap-px bg-seam'>
                    {range(DAY_TAB_COUNT).map((index) => (
                        <div key={index} className='flex h-20 flex-1 flex-col justify-center gap-2 bg-background px-3'>
                            <Skeleton className='h-3 w-10' />
                            <Skeleton className='h-4 w-14' />
                        </div>
                    ))}
                </div>
                {range(TIMELINE_ROW_COUNT).map((index) => (
                    <div key={index} className='flex h-20 flex-col justify-center gap-2 bg-card px-3'>
                        <Skeleton className='h-4 w-64 max-w-full' />
                        <Skeleton className='h-3 w-40' />
                    </div>
                ))}
                <div className='flex-1 bg-background' />
            </div>
            <div className='flex flex-col gap-4 bg-card p-3'>
                {range(SIDEBAR_BLOCK_COUNT).map((index) => (
                    <Skeleton key={index} className='h-16 w-full' />
                ))}
            </div>
        </div>
    </div>
)
