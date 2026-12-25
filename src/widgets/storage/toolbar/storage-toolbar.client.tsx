'use client'

import { Menu } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getFolderPath } from '@entities/drive/drive.folder'
import { useFolderTree } from '@entities/drive/drive.query'
import { canDropItems } from '@features/storage/drag-item/drag-item'
import { FolderBreadcrumb } from '@features/storage/folder-breadcrumb/folder-breadcrumb'
import { SelectionBar } from '@features/storage/selection-bar/selection-bar'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { ViewToolbar } from '@features/storage/view-toolbar/view-toolbar'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { useDownloadItems } from '@widgets/storage/workspace-data/use-download-items'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'

type StorageToolbarProps = { userId: string; onSelectFiles: (files: readonly File[]) => void }

/** Bar above the files: the path, the actions on the selection and the view settings. Place it inside an `@container/content` element. */
export const StorageToolbar: FC<StorageToolbarProps> = ({ userId, onSelectFiles }) => {
    const t = useTranslations()
    const { folderId, openFolder } = useFolderNavigation()
    const { data: folders = [] } = useFolderTree(userId)
    const downloadItems = useDownloadItems(userId)
    const { selectedItems } = useStorageStore(selectFolderView(folderId))
    const viewMode = useStorageStore((state) => state.viewMode)
    const sortField = useStorageStore((state) => state.sortField)
    const sortOrder = useStorageStore((state) => state.sortOrder)
    const kindFilter = useStorageStore((state) => state.kindFilter)
    const isTreeSheetOpen = useStorageStore((state) => state.isTreeSheetOpen)
    const setViewMode = useStorageStore((state) => state.setViewMode)
    const setSort = useStorageStore((state) => state.setSort)
    const setKindFilter = useStorageStore((state) => state.setKindFilter)
    const setTreeSheetOpen = useStorageStore((state) => state.setTreeSheetOpen)
    const updateFolderView = useStorageStore((state) => state.updateFolderView)
    const openDialog = useStorageStore((state) => state.openDialog)

    const [firstItem] = selectedItems
    const hasSelection = selectedItems.length > 0
    const hasFile = selectedItems.some(({ kind }) => kind === 'asset')

    return (
        <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-card'>
            <BarIconButton
                label={t('openFolderTree')}
                line='end'
                hasTooltip={false}
                aria-haspopup='dialog'
                aria-expanded={isTreeSheetOpen}
                onClick={() => setTreeSheetOpen(true)}
                className='md:hidden'>
                <Menu aria-hidden='true' className='size-4' />
            </BarIconButton>
            <FolderBreadcrumb
                folderId={folderId}
                path={getFolderPath(folders, folderId)}
                canDrop={(items, targetId) => canDropItems(items, targetId, folders)}
                onOpen={openFolder}
                className='flex-1'
            />
            {hasSelection ? (
                <SelectionBar
                    count={selectedItems.length}
                    onClear={() => updateFolderView(folderId, { selectedItems: [], detailItem: null })}
                    onDownload={hasFile ? () => void downloadItems(selectedItems) : undefined}
                    onRename={selectedItems.length === 1 ? () => openDialog({ kind: 'rename', item: firstItem }) : undefined}
                    onMove={() => openDialog({ kind: 'move', items: selectedItems })}
                    onDelete={() => openDialog({ kind: 'delete', items: selectedItems })}
                />
            ) : null}
            <div className={cn('shrink-0 items-stretch', hasSelection ? 'hidden @2xl/content:flex' : 'flex')}>
                <ViewToolbar
                    viewMode={viewMode}
                    sortField={sortField}
                    sortOrder={sortOrder}
                    kindFilter={kindFilter}
                    isTextHidden={hasSelection}
                    onViewModeChange={setViewMode}
                    onSortChange={setSort}
                    onKindFilterChange={setKindFilter}
                    onSelectFiles={onSelectFiles}
                />
            </div>
        </div>
    )
}
