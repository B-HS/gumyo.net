import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'

const LINE_WIDTH_CLASSES = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6', 'w-1/3', 'w-3/5', 'w-1/2', 'w-2/5', 'w-4/6', 'w-1/2', 'w-3/5', 'w-2/5']

export type EditorSkeletonProps = { className?: string }

/** Lines of a code editor with their numbers. The caller places it and names the loading state. */
export const EditorSkeleton: FC<EditorSkeletonProps> = ({ className }) => (
    <div data-slot='editor-skeleton' aria-hidden className={cn('flex flex-col gap-2', className)}>
        {LINE_WIDTH_CLASSES.map((widthClass, index) => (
            <div key={index} className='flex gap-3'>
                <Skeleton className='h-3.5 w-6 shrink-0' />
                <div className='min-w-0 flex-1'>
                    <Skeleton className={cn('h-3.5', widthClass)} />
                </div>
            </div>
        ))}
    </div>
)
