import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { getFolderIndentPx } from '@features/storage/folder-tree/tree-indent'
import { LoadingRegion } from '@shared/ui/loading-region'

export type FolderTreeSkeletonProps = { count?: number; depth?: number }

const DEFAULT_COUNT = 6
const LABEL_WIDTHS = ['w-20', 'w-14'] as const

export const FolderTreeSkeleton: FC<FolderTreeSkeletonProps> = ({ count = DEFAULT_COUNT, depth = 0 }) => {
    const t = useTranslations('ui')

    return (
        <LoadingRegion label={t('loading')}>
            {Array.from({ length: count }, (_, index) => (
                <div key={index} style={{ paddingInlineStart: `${getFolderIndentPx(depth)}px` }} className='flex h-9 items-center gap-1.5 pe-2'>
                    <Skeleton className='size-3 shrink-0' />
                    <Skeleton className='size-4 shrink-0' />
                    <Skeleton className={cn('h-3', LABEL_WIDTHS[index % LABEL_WIDTHS.length])} />
                </div>
            ))}
        </LoadingRegion>
    )
}
