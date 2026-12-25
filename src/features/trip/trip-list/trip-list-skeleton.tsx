import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { ListSkeleton } from '@shared/ui/list-skeleton'

export type TripListSkeletonProps = { label: string }

const TILE_COUNT = 4
const ROW_COUNT = 5

export const TripListSkeleton: FC<TripListSkeletonProps> = ({ label }) => (
    <>
        <div aria-hidden='true' className='grid gap-px border-b border-seam bg-seam lg:grid-cols-2'>
            <div className='flex min-h-64 items-center justify-center bg-card p-3.5'>
                <Skeleton className='size-56' />
            </div>
            <div className='grid grid-cols-2 gap-px'>
                {Array.from({ length: TILE_COUNT }, (_, index) => (
                    <div key={index} className='flex min-h-19 flex-col justify-between gap-1 bg-card px-3.5 py-3'>
                        <Skeleton className='h-3 w-16' />
                        <Skeleton className='h-6 w-10' />
                    </div>
                ))}
            </div>
        </div>
        <ListSkeleton label={label} variant='double' count={ROW_COUNT} hasLeading hasTrailing />
    </>
)
