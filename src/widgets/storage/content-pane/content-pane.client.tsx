'use client'

import { useDndContext } from '@dnd-kit/core'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId } from '@entities/drive/drive.util'
import { canDropItems, readDraggedItems } from '@features/storage/drag-item/drag-item'
import { FileGrid } from '@features/storage/file-grid/file-grid'
import { FileGridSkeleton } from '@features/storage/file-grid/file-grid-skeleton'
import { FileList } from '@features/storage/file-list/file-list'
import { FileListSkeleton } from '@features/storage/file-list/file-list-skeleton'
import { selectItems } from '@features/storage/item-press/select-items'
import type { ItemViewProps } from '@features/storage/item-view/item-view.type'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { useZoomLevel } from '@features/storage/zoom-level/use-zoom-level'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { LoadError } from '@shared/ui/load-error'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { ContentEmpty } from '@widgets/storage/content-pane/content-empty'
import { ContentPageNav } from '@widgets/storage/content-pane/content-page-nav'
import { DriveItemMenu } from '@widgets/storage/item-menu/drive-item-menu.client'
import { useFolderContent } from '@widgets/storage/workspace-data/use-folder-content'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'

type ContentPaneProps = { userId: string }

const GRID_SKELETON_COUNT = 8
const LIST_SKELETON_COUNT = 6

const isSameItem = (left: DriveItem, right: DriveItem) => left.kind === right.kind && getItemId(left) === getItemId(right)

/** Shows the open folder. It has to be inside a `DndContext` and in a flex column that limits its height, because only the items scroll. */
export const ContentPane: FC<ContentPaneProps> = ({ userId }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const itemsRef = useFocusHandoff(() => () => contentRef.current)
    const [retriedFolderId, setRetriedFolderId] = useState<string | null | undefined>(undefined)
    const t = useTranslations()
    const isMobile = useIsMobile()
    const { active } = useDndContext()
    const { zoomLevel } = useZoomLevel()
    const { openFolder } = useFolderNavigation()
    const {
        folderId,
        folders,
        items,
        page,
        totalPages,
        total,
        isFoldersLoading,
        isFilesLoading,
        isRefreshing,
        hasFoldersFailed,
        hasFilesFailed,
        retryFolders,
        retryFiles,
    } = useFolderContent(userId)
    const { selectedItems } = useStorageStore(selectFolderView(folderId))
    const viewMode = useStorageStore((state) => state.viewMode)
    const sortField = useStorageStore((state) => state.sortField)
    const sortOrder = useStorageStore((state) => state.sortOrder)
    const kindFilter = useStorageStore((state) => state.kindFilter)
    const setKindFilter = useStorageStore((state) => state.setKindFilter)
    const updateFolderView = useStorageStore((state) => state.updateFolderView)
    const openDialog = useStorageStore((state) => state.openDialog)

    const isRetried = retriedFolderId === folderId
    const isRetryingFolders = isRetried && isFoldersLoading
    const isRetryingFiles = isRetried && isFilesLoading
    const hasFoldersError = hasFoldersFailed || isRetryingFolders
    const hasFilesError = hasFilesFailed || isRetryingFiles
    if (isRetried && !hasFoldersError && !hasFilesError) setRetriedFolderId(undefined)

    const isFirstLoad = (isFoldersLoading && !hasFoldersError) || (isFilesLoading && !hasFilesError)
    const hasSkeleton = isFirstLoad || (isRefreshing && items.length === 0)
    const isEmpty = items.length === 0 && !hasFoldersError && !hasFilesError
    const draggedItems = readDraggedItems(active?.data.current)
    const scrollKey = [folderId, page, sortField, sortOrder, kindFilter].join()

    const readFolderView = () => selectFolderView(folderId)(useStorageStore.getState())

    const handleRetry = () => {
        flushSync(() => setRetriedFolderId(folderId))
        if (hasFoldersFailed) retryFolders()
        if (hasFilesFailed) retryFiles()
    }

    const viewProps: ItemViewProps = {
        items,
        selectedIds: new Set(selectedItems.map(getItemId)),
        isMobile,
        renderMenu: (item, trigger) => (
            <DriveItemMenu userId={userId} item={item}>
                {trigger}
            </DriveItemMenu>
        ),
        readState: () => ({ selectedItems: readFolderView().selectedItems, hasDialog: useStorageStore.getState().dialog !== null }),
        getDraggedItems: (item) => (selectedItems.some((selected) => isSameItem(selected, item)) ? selectedItems : [item]),
        canDropInto: (targetFolderId) => draggedItems !== null && canDropItems(draggedItems, targetFolderId, folders),
        onSelect: (item, mode) =>
            updateFolderView(folderId, { selectedItems: selectItems({ items, selectedItems: readFolderView().selectedItems, item, mode }) }),
        onOpenFolder: openFolder,
        onOpenDetail: (detailItem) => updateFolderView(folderId, { detailItem }),
        onCloseDetail: (item) => {
            const { detailItem } = readFolderView()
            if (detailItem !== null && isSameItem(detailItem, item)) updateFolderView(folderId, { detailItem: null })
        },
        onPreview: (asset) => openDialog({ kind: 'preview', asset, place: 'content' }),
    }

    const renderSkeleton = () =>
        viewMode === 'list' ? (
            <FileListSkeleton count={LIST_SKELETON_COUNT} />
        ) : (
            <FileGridSkeleton zoomLevel={zoomLevel} count={GRID_SKELETON_COUNT} />
        )

    const renderItems = () => {
        if (items.length > 0) return viewMode === 'list' ? <FileList {...viewProps} /> : <FileGrid {...viewProps} zoomLevel={zoomLevel} />
        if (hasFoldersError || hasFilesError) return null
        return <ContentEmpty hasFilter={kindFilter !== null} nextFocusRef={contentRef} onClearFilter={() => setKindFilter(null)} />
    }

    const loadError = (
        <LoadError
            title={t('loadError')}
            description={t('loadErrorDescription')}
            retryLabel={t('retry')}
            busyLabel={t('ui.loading')}
            isRetrying={isRetryingFolders || isRetryingFiles}
            nextFocusRef={contentRef}
            onRetry={handleRetry}
        />
    )

    return (
        <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
            <VirtualScroll
                key={scrollKey}
                mode='container'
                className='flex min-h-0 flex-1 flex-col'
                viewportClassName='relative flex min-h-0 flex-1 flex-col focus-visible:-outline-offset-1'>
                <div ref={contentRef} tabIndex={-1} className='flex shrink-0 grow flex-col outline-none'>
                    {hasSkeleton ? (
                        renderSkeleton()
                    ) : (
                        <>
                            {hasFoldersError && !hasFilesError ? loadError : null}
                            <RefreshRegion isRefreshing={isRefreshing} className={isEmpty ? 'flex grow flex-col' : undefined}>
                                <div ref={itemsRef} inert={isRefreshing} className='contents'>
                                    {renderItems()}
                                </div>
                            </RefreshRegion>
                            {hasFilesError ? loadError : null}
                        </>
                    )}
                </div>
            </VirtualScroll>
            {total > 0 ? (
                <ContentPageNav
                    page={page}
                    totalPages={totalPages}
                    total={total}
                    onPageChange={(nextPage) => updateFolderView(folderId, { page: nextPage })}
                />
            ) : null}
        </div>
    )
}
