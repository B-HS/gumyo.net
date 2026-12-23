'use client'

import { type ChangeEvent, type FC, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { DndContext, DragOverlay, type DragEndEvent, type DragStartEvent, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { TreeStructureIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@sharpening/core/components/sheet'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { toast } from 'sonner'
import type { DriveItem } from '@entities/drive/type'
import { getItemId, getItemName, isImageAsset } from '@entities/drive/util'
import { getDriveErrorMessage } from '@entities/drive/error'
import { deleteAsset, deleteFolder } from '@entities/drive/api'
import {
    DRIVE_QUERY_KEY,
    useFolderList,
    useFolderDetail,
    useAssetList,
    useAssetDetail,
    useCreateFolder,
    useQuota,
    useMoveAsset,
    useMoveFolder,
    useUpdateAsset,
} from '@entities/drive/query'
import { uploadFileWithProgress, validateBeforeUpload } from '@entities/drive/upload'
import type { TranslationKeys } from '@shared/i18n/type'
import { TREE_ASSET_LIMIT } from '@shared/constant/storage'
import { useKeyboardShortcut } from '@shared/hook/use-keyboard-shortcut'
import { useIsMobile } from '@shared/hook/use-media-query'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { LoadErrorAlert } from '@shared/ui/load-error-alert'
import { cn } from '@shared/util/utils'
import { FileTree } from '@/features/storage/file-tree/file-tree'
import { FileGrid } from '@/features/storage/file-grid/file-grid'
import { FileList } from '@/features/storage/file-grid/file-list'
import { ActionBar } from '@/features/storage/action-bar'
import { ViewToggle } from '@/features/storage/view-toggle'
import { FolderBreadcrumb } from '@/features/storage/folder-breadcrumb'
import { StoragePagination } from '@/features/storage/storage-pagination'
import { ImagePreview } from '@/features/storage/image-preview'
import { DeleteConfirmDialog } from '@/features/storage/delete-confirm-dialog'
import { RenameDialog } from '@/features/storage/rename-dialog'
import { DropZone } from '@/features/storage/drop-zone'
import { FileDetailPanel } from '@/features/storage/file-detail-panel'
import { CreateFolderDialog } from '@/features/storage/create-folder-dialog'
import { STORAGE_SHELL_CLASS } from '@/features/storage/storage-shell'
import { TransferPanel } from '@widgets/storage/transfer-panel'

type StorageLayoutProps = {
    userId: string
}

const DELETE_PROGRESS_CLEAR_DELAY_MS = 2000
const MAX_CONCURRENT_UPLOADS = 5
const CONTENT_ASSET_LIMIT = 20
const DRAG_ACTIVATION_DISTANCE_PX = 8
const TOUCH_ACTIVATION_DELAY_MS = 200
const TOUCH_ACTIVATION_TOLERANCE_PX = 5

const UPLOAD_VALIDATION_MESSAGE_KEY = {
    DRIVE_FILE_TOO_LARGE: 'errorFileTooLarge',
    DRIVE_FILE_EMPTY: 'errorFileEmpty',
    DRIVE_BLOCKED_EXTENSION: 'errorBlockedExtension',
} as const satisfies Record<NonNullable<ReturnType<typeof validateBeforeUpload>>, keyof TranslationKeys>

const StorageLayout: FC<StorageLayoutProps> = ({ userId }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const uploadQueueRef = useRef<(() => void)[]>([])
    const activeUploadsRef = useRef(0)
    const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false)
    const [isTreeSheetOpen, setIsTreeSheetOpen] = useState(false)
    const [dragItem, setDragItem] = useState<DriveItem | null>(null)

    const isMobile = useIsMobile()
    if (isTreeSheetOpen && !isMobile) setIsTreeSheetOpen(false)

    const store = useStorageStore()
    const {
        currentFolderId,
        viewMode,
        selectedIds,
        selectAll,
        clearSelection,
        setCurrentFolderId,
        deleteTarget,
        setDeleteTarget,
        setDeleteProgress,
        setRenameTarget,
        detailItem,
        setDetailItem,
        sortField,
        sortOrder,
        mimeFilter,
        page,
        setPage,
    } = store
    const { t } = useT()
    const queryClient = useQueryClient()

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE_PX } }),
        useSensor(TouchSensor, { activationConstraint: { delay: TOUCH_ACTIVATION_DELAY_MS, tolerance: TOUCH_ACTIVATION_TOLERANCE_PX } }),
    )
    const moveAssetMutation = useMoveAsset(userId)
    const moveFolderMutation = useMoveFolder(userId)
    const updateAssetMutation = useUpdateAsset(userId)
    const createFolderMutation = useCreateFolder(userId)

    const {
        data: treeFolders = [],
        isLoading: isTreeFoldersLoading,
        isLoadingError: isTreeFoldersError,
        isFetching: isTreeFoldersFetching,
        refetch: refetchTreeFolders,
    } = useFolderList(userId)
    const {
        data: treeAssets,
        isLoading: isTreeAssetsLoading,
        isLoadingError: isTreeAssetsError,
        isFetching: isTreeAssetsFetching,
        refetch: refetchTreeAssets,
    } = useAssetList(userId, { folderId: 'root', page: 1, limit: TREE_ASSET_LIMIT, sort: 'name', order: 'asc' })

    const {
        data: contentFolders = [],
        isLoading: isFoldersLoading,
        isLoadingError: isFoldersError,
        isFetching: isFoldersFetching,
        refetch: refetchContentFolders,
    } = useFolderList(userId, currentFolderId ?? undefined)
    const {
        data: contentAssetResult,
        isLoading: isAssetsLoading,
        isLoadingError: isAssetsError,
        isFetching: isAssetsFetching,
        refetch: refetchContentAssets,
    } = useAssetList(userId, {
        folderId: currentFolderId ?? 'root',
        page,
        limit: CONTENT_ASSET_LIMIT,
        sort: sortField,
        order: sortOrder,
        ...(mimeFilter ? { mimeType: mimeFilter } : {}),
    })
    const { data: folderDetail } = useFolderDetail(userId, currentFolderId)
    const { data: quota } = useQuota(userId)

    const detailAssetId = detailItem?.kind === 'asset' ? detailItem.data.id : null
    const isDetailImage = detailItem ? isImageAsset(detailItem) : false
    const { data: assetDetail } = useAssetDetail(userId, detailAssetId, isDetailImage)
    const fullImageUrl = detailAssetId !== null && assetDetail?.id === detailAssetId ? assetDetail.url : null

    const handleDragStart = (event: DragStartEvent) => {
        const item = event.active.data.current?.item as DriveItem | undefined
        if (item) setDragItem(item)
    }

    const handleDragEnd = (event: DragEndEvent) => {
        setDragItem(null)
        const { active, over } = event
        if (!over || active.id === over.id) return

        const draggedItem = active.data.current?.item as DriveItem | undefined
        if (!draggedItem) return

        const targetFolderId = over.data.current?.folderId as string | null | undefined
        if (targetFolderId === undefined) return

        if (draggedItem.kind === 'asset') {
            moveAssetMutation.mutate({ assetId: draggedItem.data.id, folderId: targetFolderId })
        } else {
            moveFolderMutation.mutate({ folderId: draggedItem.data.id, parentId: targetFolderId })
        }
    }

    const handleToggleDetailPublic = () => {
        if (!detailItem || detailItem.kind !== 'asset') return
        const asset = detailItem.data
        const newIsPublic = !asset.isPublic
        updateAssetMutation.mutate(
            { assetId: asset.id, input: { isPublic: newIsPublic } },
            { onSuccess: () => setDetailItem({ kind: 'asset', data: { ...asset, isPublic: newIsPublic } }) },
        )
    }

    const isDeleteOpen = deleteTarget !== null && deleteTarget.length > 0
    const deleteCount = deleteTarget?.length ?? 0
    const deleteName = deleteTarget?.length === 1 ? getItemName(deleteTarget[0]) : t.selectedCount(deleteCount)

    const handleDeleteConfirm = async () => {
        if (!deleteTarget || deleteTarget.length === 0) return
        const targets = [...deleteTarget]
        setDeleteTarget(null)
        clearSelection()

        const total = targets.length
        let completed = 0
        let failed = 0

        setDeleteProgress({ current: 0, total, failed: 0 })

        for (const item of targets) {
            try {
                if (item.kind === 'folder') await deleteFolder(item.data.id)
                else await deleteAsset(item.data.id)
                completed++
            } catch {
                failed++
            }
            setDeleteProgress({ current: completed + failed, total, failed })
        }

        queryClient.invalidateQueries({ queryKey: DRIVE_QUERY_KEY.all(userId) })
        queryClient.invalidateQueries({ queryKey: DRIVE_QUERY_KEY.quota(userId) })

        if (failed > 0) toast.error(t.deletePartialFail(failed, total))

        setTimeout(() => setDeleteProgress(null), DELETE_PROGRESS_CLEAR_DELAY_MS)
    }

    const breadcrumb = folderDetail?.breadcrumb ?? []
    const contentAssets = contentAssetResult?.data ?? []
    const pagination = contentAssetResult?.pagination
    const totalPages = pagination ? Math.ceil(pagination.total / pagination.limit) : page
    const hasPagination = totalPages > 1 || page > 1

    const isTreeLoading = isTreeFoldersLoading || isTreeAssetsLoading
    const isTreeError = isTreeFoldersError || isTreeAssetsError
    const isContentLoading = isFoldersLoading || isAssetsLoading
    const isContentError = isFoldersError || isAssetsError

    const items: DriveItem[] = [
        ...contentFolders.map((f) => ({ kind: 'folder' as const, data: f })),
        ...contentAssets.map((a) => ({ kind: 'asset' as const, data: a })),
    ]

    const allIds = items.map(getItemId)
    const selectedItems = items.filter((item) => selectedIds.has(getItemId(item)))

    const handleNavigateFolder = (folderId: string) => setCurrentFolderId(folderId)

    const handleTreeRetry = () => {
        refetchTreeFolders()
        refetchTreeAssets()
    }

    const handleContentRetry = () => {
        refetchContentFolders()
        refetchContentAssets()
    }

    const processUploadQueue = () => {
        while (activeUploadsRef.current < MAX_CONCURRENT_UPLOADS && uploadQueueRef.current.length > 0) {
            const next = uploadQueueRef.current.shift()
            if (next) next()
        }
    }

    const handleUpload = (files: File[]) => {
        files.forEach((file) => {
            const validationError = validateBeforeUpload(file)
            if (validationError) {
                toast.error(t[UPLOAD_VALIDATION_MESSAGE_KEY[validationError]])
                return
            }

            const uploadId = crypto.randomUUID()
            store.addUpload({ id: uploadId, fileName: file.name, progress: 0, status: 'pending' })

            uploadQueueRef.current.push(() => {
                activeUploadsRef.current++
                store.updateUploadStatus(uploadId, 'uploading')

                uploadFileWithProgress(file, currentFolderId, (pct) => {
                    store.updateUploadProgress(uploadId, pct)
                })
                    .then(() => {
                        store.updateUploadStatus(uploadId, 'done')
                        toast.success(t.uploadSuccess)
                        queryClient.invalidateQueries({ queryKey: DRIVE_QUERY_KEY.assets(userId) })
                        queryClient.invalidateQueries({ queryKey: DRIVE_QUERY_KEY.quota(userId) })
                    })
                    .catch((error) => {
                        store.updateUploadStatus(uploadId, 'error')
                        toast.error(getDriveErrorMessage(error, t))
                        queryClient.invalidateQueries({ queryKey: DRIVE_QUERY_KEY.assets(userId) })
                    })
                    .finally(() => {
                        activeUploadsRef.current--
                        processUploadQueue()
                    })
            })
        })
        processUploadQueue()
    }

    const handleUploadClick = () => fileInputRef.current?.click()

    const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? [])
        if (files.length > 0) handleUpload(files)
        event.target.value = ''
    }

    const handleCreateFolder = (name: string) => {
        createFolderMutation.mutate({ name, parentId: currentFolderId })
    }

    const handleKeyDelete = () => {
        if (selectedItems.length > 0) setDeleteTarget(selectedItems)
    }
    const handleKeyRename = () => {
        if (selectedItems.length === 1) setRenameTarget(selectedItems[0])
    }
    const handleSelectAll = () => selectAll(allIds)

    const renderContentBody = () => {
        if (isContentError) {
            return (
                <LoadErrorAlert
                    title={t.loadError}
                    description={t.loadErrorDescription}
                    retryLabel={t.retry}
                    loadingLabel={t.loading}
                    onRetry={handleContentRetry}
                    isRetrying={isFoldersFetching || isAssetsFetching}
                />
            )
        }
        if (viewMode === 'list') return <FileList items={items} onNavigateFolder={handleNavigateFolder} isLoading={isContentLoading} />
        return <FileGrid items={items} onNavigateFolder={handleNavigateFolder} isLoading={isContentLoading} />
    }

    const treeContent = (
        <FileTree
            userId={userId}
            folders={treeFolders}
            assets={treeAssets?.data ?? []}
            quota={quota}
            isLoading={isTreeLoading}
            isError={isTreeError}
            isRetrying={isTreeFoldersFetching || isTreeAssetsFetching}
            onRetry={handleTreeRetry}
            onCreateFolder={() => setIsCreateFolderOpen(true)}
        />
    )

    useKeyboardShortcut([
        { key: 'Delete', handler: handleKeyDelete },
        { key: 'Backspace', handler: handleKeyDelete },
        { key: 'F2', handler: handleKeyRename },
        { key: 'a', ctrl: true, handler: handleSelectAll },
        { key: 'Escape', handler: clearSelection },
    ])

    return (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className={STORAGE_SHELL_CLASS}>
                <aside
                    aria-label={t.folders}
                    className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex'>
                    {treeContent}
                </aside>

                <section aria-label={t.myStorage} className='@container/content flex min-w-0 flex-1 flex-col'>
                    <h1 className='sr-only'>{t.myStorage}</h1>
                    <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
                        <Button
                            type='button'
                            variant='ghost'
                            size='bar-icon'
                            aria-label={t.openFolderTree}
                            onClick={() => setIsTreeSheetOpen(true)}
                            className='border-e border-border md:hidden'>
                            <TreeStructureIcon aria-hidden='true' />
                        </Button>
                        <FolderBreadcrumb breadcrumb={breadcrumb} onNavigate={setCurrentFolderId} className='min-w-0 flex-1' />
                        <ActionBar items={items} />
                        <div className={cn('flex shrink-0 items-stretch', selectedIds.size > 0 && 'hidden @2xl/content:flex')}>
                            <ViewToggle onUploadClick={handleUploadClick} />
                        </div>
                    </div>
                    <TransferPanel />
                    <DropZone onDrop={handleUpload} className='min-h-0 flex-1'>
                        <VirtualScroll mode='container' className='h-full' viewportClassName='h-full'>
                            {renderContentBody()}
                        </VirtualScroll>
                    </DropZone>
                    {hasPagination && <StoragePagination page={page} totalPages={totalPages} onPageChange={setPage} />}
                </section>

                {detailItem && (
                    <FileDetailPanel
                        detailItem={detailItem}
                        fullImageUrl={fullImageUrl}
                        onClose={() => setDetailItem(null)}
                        onTogglePublic={handleToggleDetailPublic}
                    />
                )}
            </div>

            <Sheet open={isTreeSheetOpen && isMobile} onOpenChange={setIsTreeSheetOpen}>
                <SheetContent
                    side='left'
                    hasCloseButton={false}
                    aria-describedby={undefined}
                    className='w-72 bg-sidebar p-0 text-sidebar-foreground md:hidden'>
                    <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 border-sidebar-border py-0 ps-3 pe-0'>
                        <SheetTitle className='min-w-0 truncate leading-normal'>{t.folders}</SheetTitle>
                        <SheetClose asChild>
                            <CloseBarButton label={t.close} className='border-sidebar-border' />
                        </SheetClose>
                    </SheetHeader>
                    {treeContent}
                </SheetContent>
            </Sheet>

            <ImagePreview />
            <DeleteConfirmDialog open={isDeleteOpen} name={deleteName} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget(null)} />
            <RenameDialog userId={userId} />
            <CreateFolderDialog
                open={isCreateFolderOpen}
                onOpenChange={setIsCreateFolderOpen}
                onConfirm={handleCreateFolder}
                isPending={createFolderMutation.isPending}
            />
            <input ref={fileInputRef} type='file' multiple className='hidden' onChange={handleFileInputChange} />

            <DragOverlay>
                {dragItem && (
                    <div className='inline-flex max-w-64 items-center gap-2 border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground'>
                        <span className='truncate leading-normal'>{getItemName(dragItem)}</span>
                    </div>
                )}
            </DragOverlay>
        </DndContext>
    )
}

export { StorageLayout }
