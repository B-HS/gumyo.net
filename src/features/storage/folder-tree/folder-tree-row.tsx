'use client'

import { useDroppable } from '@dnd-kit/core'
import { ChevronRight, Folder, FolderOpen } from 'lucide-react'
import type { FC, ReactElement, ReactNode } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import type { DriveFolder, DriveItem } from '@entities/drive/drive.type'
import { createDropId } from '@features/storage/drag-item/drag-item'
import { getFolderIndentPx } from '@features/storage/folder-tree/tree-indent'
import { useDoubleClick } from '@features/storage/use-double-click/use-double-click'

export type FolderTreeRowProps = {
    folder: DriveFolder
    depth: number
    isExpanded: boolean
    isCurrent: boolean
    isMobile: boolean
    canDrop: boolean
    renderMenu: (item: DriveItem, trigger: ReactElement) => ReactNode
    onOpen: () => void
    onExpandedChange: (isExpanded: boolean) => void
}

/** On a wide screen one press expands the folder and two presses open it. On a phone one press does both, and on the open folder it only expands. */
export const FolderTreeRow: FC<FolderTreeRowProps> = ({
    folder,
    depth,
    isExpanded,
    isCurrent,
    isMobile,
    canDrop,
    renderMenu,
    onOpen,
    onExpandedChange,
}) => {
    const { setNodeRef, isOver } = useDroppable({ id: createDropId('tree', folder.id), data: { folderId: folder.id }, disabled: !canDrop })
    const toggle = () => onExpandedChange(!isExpanded)
    const { onClick } = useDoubleClick({ onSingleClick: toggle, onDoubleClick: onOpen })
    const FolderIcon = isExpanded ? FolderOpen : Folder

    const handleMobileClick = () => {
        if (isCurrent) {
            toggle()
            return
        }
        onExpandedChange(true)
        onOpen()
    }

    return renderMenu(
        { kind: 'folder', data: folder },
        <SidebarNavItem
            asChild
            isActive={isCurrent}
            icon={
                <span aria-hidden='true' className='flex items-center gap-1.5'>
                    <ChevronRight className={cn('size-3 transition-transform duration-150', isExpanded && 'rotate-90')} />
                    <FolderIcon className='size-4' />
                </span>
            }
            style={{ paddingInlineStart: `${getFolderIndentPx(depth)}px` }}
            className={cn(
                'w-full min-w-0 gap-1.5 pe-2 text-start data-[state=open]:bg-sidebar-accent/70',
                !isCurrent && 'font-normal',
                isOver && 'bg-sidebar-accent ring-1 ring-signal ring-inset',
            )}>
            <button
                ref={setNodeRef}
                type='button'
                aria-expanded={isExpanded}
                data-drive-place='tree'
                data-drive-item-id={folder.id}
                onClick={isMobile ? handleMobileClick : onClick}>
                {folder.name}
            </button>
        </SidebarNavItem>,
    )
}
