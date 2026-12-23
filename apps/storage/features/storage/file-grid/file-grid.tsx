'use client'

import type { FC } from 'react'
import { FolderOpenIcon } from '@phosphor-icons/react'
import { Empty } from '@sharpening/core/components/empty'
import type { DriveItem } from '@entities/drive/type'
import { getItemId } from '@entities/drive/util'
import { ZOOM_GRID_SIZES } from '@shared/constant/storage'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { FileCard } from '@/features/storage/file-grid/file-card'
import { GridSkeleton } from '@/features/storage/file-grid/grid-skeleton'

const GRID_SKELETON_CELL_COUNT = 8

type FileGridProps = {
    items: DriveItem[]
    onNavigateFolder: (folderId: string) => void
    isLoading: boolean
}

const FileGrid: FC<FileGridProps> = ({ items, onNavigateFolder, isLoading }) => {
    const { t } = useT()
    const { zoomLevel } = useStorageStore()
    const zoom = ZOOM_GRID_SIZES[zoomLevel]
    const gridStyle = { gridTemplateColumns: `repeat(auto-fill, minmax(${zoom.minmax}, 1fr))` }

    if (isLoading) {
        return (
            <div role='status' aria-label={t.loading} className='min-h-full p-3'>
                <GridSkeleton cellCount={GRID_SKELETON_CELL_COUNT} zoomLevel={zoomLevel} />
            </div>
        )
    }

    if (items.length === 0) {
        return <Empty title={t.emptyFolder} icon={<FolderOpenIcon aria-hidden='true' className='size-6' />} className='min-h-full' />
    }

    return (
        <div className='min-h-full p-3'>
            <div className='grid ps-px pt-px' style={gridStyle}>
                {items.map((item) => (
                    <FileCard key={getItemId(item)} item={item} onNavigateFolder={onNavigateFolder} />
                ))}
            </div>
        </div>
    )
}

export { FileGrid }
