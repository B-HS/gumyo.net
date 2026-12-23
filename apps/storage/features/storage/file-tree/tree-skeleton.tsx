import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@shared/util/utils'
import { getTreeIndentPx } from '@/features/storage/file-tree/tree-indent'

const TREE_SKELETON_ROW_COUNT = 6
const TREE_SKELETON_DEPTH_CYCLE = 3
const TREE_SKELETON_LABEL_WIDTHS = ['w-20', 'w-14'] as const

const TreeSkeleton: FC = () => (
    <>
        {Array.from({ length: TREE_SKELETON_ROW_COUNT }, (_, index) => (
            <div
                key={index}
                style={{ paddingInlineStart: `${getTreeIndentPx(index % TREE_SKELETON_DEPTH_CYCLE)}px` }}
                className='flex h-8 items-center gap-1.5 pe-2'>
                <Skeleton className='size-3 shrink-0' />
                <Skeleton className='size-4 shrink-0' />
                <Skeleton className={cn('h-3', TREE_SKELETON_LABEL_WIDTHS[index % TREE_SKELETON_LABEL_WIDTHS.length])} />
            </div>
        ))}
    </>
)

export { TreeSkeleton }
