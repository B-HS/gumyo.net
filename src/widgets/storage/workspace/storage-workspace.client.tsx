'use client'

import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef } from 'react'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { DropZone } from '@features/storage/drop-zone/drop-zone'
import { useStorageStore } from '@features/storage/store/storage-store'
import { ContentPane } from '@widgets/storage/content-pane/content-pane.client'
import { FileDetail } from '@widgets/storage/file-detail/file-detail.client'
import { ImagePreviewDialog } from '@widgets/storage/file-detail/image-preview-dialog.client'
import { FolderRail } from '@widgets/storage/folder-rail/folder-rail.client'
import { FolderTreeSheet } from '@widgets/storage/folder-rail/folder-tree-sheet.client'
import { ItemDialogs } from '@widgets/storage/item-dialogs/item-dialogs.client'
import { StorageToolbar } from '@widgets/storage/toolbar/storage-toolbar.client'
import { TransferPanel } from '@widgets/storage/transfer-panel/transfer-panel.client'
import { useDriveUpload } from '@widgets/storage/transfer-panel/use-drive-upload'
import { moveLabelToPointer } from '@widgets/storage/workspace/move-label-to-pointer'
import { useItemDrag } from '@widgets/storage/workspace/use-item-drag'
import { useToastOffset } from '@widgets/storage/workspace/use-toast-offset'
import { useViewerGuard } from '@widgets/storage/workspace/use-viewer-guard'
import { useWorkspaceShortcuts } from '@widgets/storage/workspace/use-workspace-shortcuts'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'

type StorageWorkspaceProps = { userId: string }

const DND_CONTEXT_ID = 'storage-workspace'
const LABEL_MODIFIERS = [moveLabelToPointer]

export const StorageWorkspace: FC<StorageWorkspaceProps> = ({ userId }) => {
    const barsRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const { folderId } = useFolderNavigation()
    const uploadFiles = useDriveUpload(userId)
    const closeDialog = useStorageStore((state) => state.closeDialog)
    const { dragLabel, readIsDragging, contextProps } = useItemDrag(userId)

    const handleUpload = (files: readonly File[]) => uploadFiles(files, folderId)

    useEffect(() => closeDialog, [closeDialog])
    useToastOffset(barsRef)
    useViewerGuard(userId)
    useWorkspaceShortcuts({ userId, readIsDragging })

    return (
        <DndContext id={DND_CONTEXT_ID} {...contextProps}>
            <main className='flex h-viewport-body min-h-0 overflow-hidden bg-background'>
                <FolderRail userId={userId} />
                <section aria-label={t('myStorage')} className='@container/content flex min-w-0 flex-1 flex-col'>
                    <h1 tabIndex={-1} data-drive-place='content' data-drive-item-id={DRIVE_ROOT_FOLDER_ID} className='sr-only'>
                        {t('myStorage')}
                    </h1>
                    <div ref={barsRef} className='flex shrink-0 flex-col'>
                        <StorageToolbar userId={userId} onSelectFiles={handleUpload} />
                        <TransferPanel />
                    </div>
                    <DropZone title={t('dropFiles')} onDrop={handleUpload} className='flex min-h-0 flex-1 flex-col'>
                        <ContentPane userId={userId} />
                    </DropZone>
                </section>
                <FileDetail userId={userId} />
            </main>
            <FolderTreeSheet userId={userId} />
            <ItemDialogs userId={userId} />
            <ImagePreviewDialog userId={userId} />
            <DragOverlay modifiers={LABEL_MODIFIERS}>
                {dragLabel === null ? null : (
                    <div className='inline-flex max-w-64 items-center border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground'>
                        <span className='truncate leading-normal'>{dragLabel}</span>
                    </div>
                )}
            </DragOverlay>
        </DndContext>
    )
}
