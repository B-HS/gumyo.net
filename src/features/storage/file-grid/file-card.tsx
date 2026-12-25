'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getItemName } from '@entities/drive/drive.util'
import { ZOOM_STYLE } from '@features/storage/file-grid/zoom-level.constant'
import { getFileStatus } from '@features/storage/file-status/get-file-status'
import { FileThumbnail } from '@features/storage/file-thumbnail/file-thumbnail'
import type { ItemViewItemProps } from '@features/storage/item-view/item-view.type'
import { useItemView } from '@features/storage/item-view/use-item-view'
import type { ZoomLevel } from '@features/storage/zoom-level/use-zoom-level'

export type FileCardProps = ItemViewItemProps & { zoomLevel: ZoomLevel }

export const FileCard: FC<FileCardProps> = ({ zoomLevel, renderMenu, ...itemProps }) => {
    const { item } = itemProps
    const t = useTranslations()
    const { isSelected, isDragging, isDropTarget, setDragRef, setDropRef, buttonProps } = useItemView({ ...itemProps, pressMode: 'single' })
    const zoom = ZOOM_STYLE[zoomLevel]
    const status = getFileStatus(item, t)

    const setRef = (element: HTMLButtonElement | null) => {
        setDragRef(element)
        setDropRef(element)
    }

    return renderMenu(
        item,
        <button
            {...buttonProps}
            ref={setRef}
            type='button'
            aria-pressed={isSelected}
            className={cn(
                'relative -ms-px -mt-px flex min-w-0 flex-col items-center gap-2 border border-border p-3 text-center transition-colors focus-visible:-outline-offset-1',
                isSelected ? 'z-1 border-signal bg-muted' : 'bg-card hover:bg-muted/60 data-[state=open]:bg-muted',
                isDragging && '*:opacity-50',
                isDropTarget && 'ring-1 ring-signal ring-inset',
            )}>
            <FileThumbnail
                item={item}
                size={zoom.thumbnailSize}
                iconClassName={zoom.icon}
                className={cn(zoom.thumbnail, status?.isUploading && 'animate-pulse')}
            />
            <span className='flex w-full min-w-0 flex-col gap-0.5'>
                <span className={cn('truncate leading-normal', zoom.name, status?.isUploading && 'text-muted-foreground')}>{getItemName(item)}</span>
                {status && <span className={cn('truncate text-2xs leading-normal text-muted-foreground', status.className)}>{status.text}</span>}
            </span>
        </button>,
    )
}
