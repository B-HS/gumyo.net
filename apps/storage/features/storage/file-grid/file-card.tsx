'use client'

import { type FC, useRef } from 'react'
import Image from 'next/image'
import { FolderIcon } from '@phosphor-icons/react'
import { useDraggable } from '@dnd-kit/core'
import type { DriveItem } from '@entities/drive/type'
import { getItemId, getItemName, isImageAsset } from '@entities/drive/util'
import { ZOOM_GRID_SIZES } from '@shared/constant/storage'
import { useDoubleClick } from '@shared/hook/use-double-click'
import { useIsMobile } from '@shared/hook/use-media-query'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { getFileIcon } from '@shared/util/file-icon-map'
import { formatFileSize } from '@shared/util/format-file-size'
import { cn } from '@shared/util/utils'
import { FileContextMenu } from '@/features/storage/file-context-menu'
import { canOpenDeferredDetail } from '@/features/storage/file-grid/can-open-deferred-detail'

type FileCardProps = {
    item: DriveItem
    onNavigateFolder: (folderId: string) => void
}

const FileCard: FC<FileCardProps> = ({ item, onNavigateFolder }) => {
    const selectionAtClickRef = useRef<Set<string> | null>(null)
    const isMobile = useIsMobile()
    const { t } = useT()
    const { select, setDetailItem, setPreview, zoomLevel } = useStorageStore()
    const id = getItemId(item)
    const isItemSelected = useStorageStore((state) => state.selectedIds.has(id))
    const name = getItemName(item)
    const isFolder = item.kind === 'folder'
    const isImage = isImageAsset(item)
    const isPreparing = item.kind === 'asset' && (item.data.uploadStatus === 'preparing' || item.data.uploadStatus === 'uploading')
    const ItemIcon = isFolder ? FolderIcon : getFileIcon(name).icon
    const zoom = ZOOM_GRID_SIZES[zoomLevel]
    const thumbnail = item.kind === 'asset' ? item.data.thumbnail : null

    const getStatus = () => {
        if (item.kind === 'folder') return null
        if (isPreparing) return { text: t.uploadingStatus, className: undefined }
        if (item.data.uploadStatus === 'failed') return { text: t.uploadFailedStatus, className: 'text-destructive' }
        return { text: formatFileSize(item.data.sizeBytes), className: 'font-mono tabular-nums' }
    }

    const status = getStatus()

    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data: { item } })

    const { onClick } = useDoubleClick({
        onSingleClick: () => {
            if (isMobile && isFolder) {
                onNavigateFolder(item.data.id)
                return
            }
            select(id)
            selectionAtClickRef.current = useStorageStore.getState().selectedIds
            if (isMobile) setDetailItem(item)
        },
        onDeferredSingleClick: () => {
            if (isMobile || !canOpenDeferredDetail(selectionAtClickRef.current)) return
            setDetailItem(item)
        },
        onDoubleClick: () => {
            if (isMobile) return
            if (isFolder) {
                onNavigateFolder(item.data.id)
                return
            }
            if (isImage && item.kind === 'asset') setPreview(item.data, item.data.thumbnail)
        },
    })

    return (
        <FileContextMenu item={item}>
            <button
                ref={setNodeRef}
                {...attributes}
                {...listeners}
                type='button'
                onClick={onClick}
                aria-pressed={isItemSelected}
                data-selected={isItemSelected}
                className={cn(
                    'relative -ms-px -mt-px flex min-w-0 flex-col items-center gap-2 border border-border p-3 text-center transition-colors focus-visible:-outline-offset-1',
                    isItemSelected ? 'z-1 border-signal bg-muted' : 'bg-card hover:bg-muted/60 data-[state=open]:bg-muted',
                    isDragging && '*:opacity-50',
                )}>
                <span className={cn('flex shrink-0 items-center justify-center overflow-hidden', zoom.container, isPreparing && 'animate-pulse')}>
                    {isImage && thumbnail ? (
                        <Image src={thumbnail} alt='' width={zoom.containerPx} height={zoom.containerPx} className='size-full object-cover' />
                    ) : (
                        <ItemIcon aria-hidden='true' weight={isFolder ? 'duotone' : 'regular'} className={cn(zoom.icon, 'text-muted-foreground')} />
                    )}
                </span>
                <span className='flex w-full min-w-0 flex-col gap-0.5'>
                    <span className={cn('truncate leading-normal', zoom.text, isPreparing && 'text-muted-foreground')}>{name}</span>
                    {status && <span className={cn('truncate text-2xs leading-normal text-muted-foreground', status.className)}>{status.text}</span>}
                </span>
            </button>
        </FileContextMenu>
    )
}

export { FileCard }
