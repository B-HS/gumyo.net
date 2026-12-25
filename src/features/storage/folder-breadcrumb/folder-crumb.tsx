'use client'

import { useDroppable } from '@dnd-kit/core'
import type { FC } from 'react'
import { BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from '@sharpening/core/components/breadcrumb'
import { cn } from '@sharpening/core/lib/cn'
import type { DriveItem } from '@entities/drive/drive.type'
import { createDropId, readDraggedItems } from '@features/storage/drag-item/drag-item'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type FolderCrumbProps = {
    folderId: string | null
    name: string
    isCurrent: boolean
    canDrop: (items: readonly DriveItem[], folderId: string | null) => boolean
    onOpen: (folderId: string | null) => void
}

const CELL_CLASS = 'flex items-center px-1 @3xl/content:max-w-64'
const TEXT_CLASS = 'truncate leading-normal'

/** One step of the path. Files and folders can be dropped on it. */
export const FolderCrumb: FC<FolderCrumbProps> = ({ folderId, name, isCurrent, canDrop, onOpen }) => {
    const linkRef = useFocusHandoff((leaving) => {
        const crumb = leaving.closest('li')
        return () => crumb?.querySelector<HTMLElement>('[aria-current=page]')
    })
    const { setNodeRef, isOver, active } = useDroppable({ id: createDropId('path', folderId), data: { folderId } })
    const draggedItems = isOver ? readDraggedItems(active?.data.current) : null
    const isDropTarget = draggedItems !== null && canDrop(draggedItems, folderId)

    return (
        <BreadcrumbItem ref={setNodeRef} className={cn('items-stretch', isDropTarget && 'ring-1 ring-signal ring-inset')}>
            {isCurrent ? (
                <BreadcrumbPage tabIndex={-1} className={cn(CELL_CLASS, 'max-w-48 focus-visible:-outline-offset-1')}>
                    <span className={TEXT_CLASS}>{name}</span>
                </BreadcrumbPage>
            ) : (
                <BreadcrumbLink asChild>
                    <button
                        ref={linkRef}
                        type='button'
                        onClick={() => onOpen(folderId)}
                        className={cn(CELL_CLASS, 'max-w-32 focus-visible:-outline-offset-1')}>
                        <span className={TEXT_CLASS}>{name}</span>
                    </button>
                </BreadcrumbLink>
            )}
        </BreadcrumbItem>
    )
}
