import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { FileListHead } from '@features/storage/file-list/file-list-head'
import { LineClipFrame } from '@shared/ui/line-clip-frame'
import { LoadingRegion } from '@shared/ui/loading-region'

export type FileListSkeletonProps = { count: number }

export const FileListSkeleton: FC<FileListSkeletonProps> = ({ count }) => {
    const t = useTranslations('ui')

    return (
        <div className='flex flex-col bg-card'>
            <FileListHead />
            <LoadingRegion label={t('loading')}>
                <LineClipFrame>
                    <div className='-mb-px flex flex-col'>
                        {Array.from({ length: count }, (_, index) => (
                            <div key={index} className='flex h-9 items-stretch border-b border-border'>
                                <span className='flex w-10 shrink-0 items-center justify-center'>
                                    <Skeleton className='size-4' />
                                </span>
                                <span className='flex min-w-0 flex-1 items-center gap-3 pe-3'>
                                    <Skeleton className='size-4 shrink-0' />
                                    <Skeleton className='h-3 flex-1' />
                                    <span className='flex w-20 shrink-0 justify-end'>
                                        <Skeleton className='h-2.5 w-14' />
                                    </span>
                                    <span className='hidden w-28 shrink-0 justify-end sm:flex'>
                                        <Skeleton className='h-2.5 w-20' />
                                    </span>
                                </span>
                            </div>
                        ))}
                    </div>
                </LineClipFrame>
            </LoadingRegion>
        </div>
    )
}
