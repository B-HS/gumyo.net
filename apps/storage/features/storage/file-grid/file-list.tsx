'use client'

import type { FC } from 'react'
import { FolderOpenIcon } from '@phosphor-icons/react'
import { Empty } from '@sharpening/core/components/empty'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { DriveItem } from '@entities/drive/type'
import { getItemId } from '@entities/drive/util'
import { useT } from '@shared/provider/i18n-provider'
import { FileListRow } from '@/features/storage/file-grid/file-list-row'

const LIST_SKELETON_ROW_COUNT = 6

type FileListProps = {
    items: DriveItem[]
    onNavigateFolder: (folderId: string) => void
    isLoading: boolean
}

const FileList: FC<FileListProps> = ({ items, onNavigateFolder, isLoading }) => {
    const { t } = useT()

    if (!isLoading && items.length === 0) {
        return <Empty title={t.emptyFolder} icon={<FolderOpenIcon aria-hidden='true' className='size-6' />} className='min-h-full' />
    }

    return (
        <div className='flex min-h-full flex-col bg-card'>
            <div className='sticky top-0 z-10 flex h-8 shrink-0 items-stretch border-b border-border bg-muted text-2xs font-medium tracking-[0.025em] text-muted-foreground uppercase'>
                <span aria-hidden='true' className='w-10 shrink-0' />
                <span className='flex min-w-0 flex-1 items-center gap-3 pe-3'>
                    <span className='min-w-0 flex-1 truncate ps-7 leading-normal'>{t.columnName}</span>
                    <span className='w-20 shrink-0 text-end'>{t.columnSize}</span>
                    <span className='hidden w-28 shrink-0 text-end sm:block'>{t.columnModified}</span>
                </span>
            </div>
            {isLoading ? (
                <div role='status' aria-label={t.loading}>
                    {Array.from({ length: LIST_SKELETON_ROW_COUNT }, (_, index) => (
                        <div key={index} aria-hidden='true' className='flex h-9 items-stretch border-b border-border'>
                            <span className='flex w-10 shrink-0 items-center justify-center'>
                                <Skeleton className='size-4' />
                            </span>
                            <span className='flex min-w-0 flex-1 items-center gap-3 pe-3'>
                                <Skeleton className='size-4 shrink-0' />
                                <Skeleton className='h-3 flex-1' />
                                <Skeleton className='h-3 w-16 shrink-0' />
                            </span>
                        </div>
                    ))}
                </div>
            ) : (
                <ul>
                    {items.map((item) => (
                        <FileListRow key={getItemId(item)} item={item} onNavigateFolder={onNavigateFolder} />
                    ))}
                </ul>
            )}
        </div>
    )
}

export { FileList }
