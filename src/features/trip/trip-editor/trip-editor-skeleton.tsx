import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

type TripEditorSkeletonProps = { label: string }

const TABS = [0, 1, 2, 3, 4]
const FIELDS = [0, 1, 2, 3, 4, 5]

export const TripEditorSkeleton: FC<TripEditorSkeletonProps> = ({ label }) => (
    <LoadingRegion label={label} className='flex flex-col'>
        <div className='flex h-9 shrink-0 items-stretch overflow-hidden border-b border-border bg-muted/35'>
            {TABS.map((tab) => (
                <div key={tab} className='flex shrink-0 items-center border-e border-border px-3.5'>
                    <Skeleton className='h-3 w-14' />
                </div>
            ))}
        </div>
        <div className='flex h-9 shrink-0 items-center border-b border-border bg-card px-3.5'>
            <Skeleton className='h-3 w-24' />
        </div>
        <div className='grid gap-3 border-b border-border bg-card px-3.5 py-4 sm:grid-cols-2'>
            {FIELDS.map((field) => (
                <div key={field} className='flex flex-col gap-1.5'>
                    <Skeleton className='h-3 w-20' />
                    <Skeleton className='h-8 w-full' />
                </div>
            ))}
        </div>
    </LoadingRegion>
)
