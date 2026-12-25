import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export type FolderPickerSkeletonProps = { label: string }

const ROW_COUNT = 5

/**
 * First load of the folders, for the `status` of `FolderPicker`.
 */
export const FolderPickerSkeleton: FC<FolderPickerSkeletonProps> = ({ label }) => (
    <LoadingRegion label={label} className='p-1'>
        {Array.from({ length: ROW_COUNT }, (_, index) => (
            <div key={index} className='flex h-7 items-center gap-2 px-2'>
                <Skeleton className='size-3.5 shrink-0' />
                <Skeleton className='h-3 w-2/5' />
            </div>
        ))}
    </LoadingRegion>
)
