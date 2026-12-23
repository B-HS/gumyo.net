import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'

const TILE_COUNT = 4
const ROW_COUNT = 5

export const TripCardsSkeleton: FC = () => (
    <div className='flex flex-col gap-px bg-seam'>
        <div className='grid gap-px bg-seam lg:grid-cols-2'>
            <div className='min-h-64 bg-card p-3'>
                <Skeleton className='mx-auto size-56' />
            </div>
            <div className='grid grid-cols-2 gap-px bg-seam'>
                {Array.from({ length: TILE_COUNT }, (_, index) => (
                    <div key={index} className='flex flex-col justify-between gap-5 bg-card p-3'>
                        <Skeleton className='h-3 w-16' />
                        <Skeleton className='h-6 w-10' />
                    </div>
                ))}
            </div>
        </div>
        {Array.from({ length: ROW_COUNT }, (_, index) => (
            <div key={index} className='flex h-14 items-center bg-card px-3'>
                <Skeleton className='h-4 w-64 max-w-full' />
            </div>
        ))}
    </div>
)
