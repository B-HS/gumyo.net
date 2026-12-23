'use client'

import { type FC, useState } from 'react'
import { CaretRightIcon, FolderIcon, FolderOpenIcon } from '@phosphor-icons/react'
import { useDroppable } from '@dnd-kit/core'
import type { DriveFolder, DriveItem } from '@entities/drive/type'
import { useFolderList, useAssetList } from '@entities/drive/query'
import { TREE_ASSET_LIMIT } from '@shared/constant/storage'
import { useDoubleClick } from '@shared/hook/use-double-click'
import { cn } from '@shared/util/utils'
import { useStorageStore } from '@shared/store/storage-store'
import { FileContextMenu } from '@/features/storage/file-context-menu'
import { TreeFileNode } from '@/features/storage/file-tree/tree-file-node'
import { getTreeIndentPx } from '@/features/storage/file-tree/tree-indent'

type TreeNodeProps = {
    userId: string
    folder: DriveFolder
    depth: number
}

const TreeNode: FC<TreeNodeProps> = ({ userId, folder, depth }) => {
    const [isExpanded, setIsExpanded] = useState(false)
    const { currentFolderId, setCurrentFolderId } = useStorageStore()
    const isActive = currentFolderId === folder.id

    const { setNodeRef, isOver } = useDroppable({ id: `folder-drop-${folder.id}`, data: { folderId: folder.id } })

    const { data: childFolders = [] } = useFolderList(userId, folder.id)
    const { data: childAssets } = useAssetList(userId, { folderId: folder.id, page: 1, limit: TREE_ASSET_LIMIT, sort: 'name', order: 'asc' })

    const folderItem: DriveItem = { kind: 'folder', data: folder }

    const { onClick } = useDoubleClick({
        onSingleClick: () => setIsExpanded((prev) => !prev),
        onDoubleClick: () => setCurrentFolderId(folder.id),
    })

    return (
        <div ref={setNodeRef}>
            <FileContextMenu item={folderItem}>
                <button
                    type='button'
                    onClick={onClick}
                    aria-expanded={isExpanded}
                    aria-current={isActive ? 'page' : undefined}
                    style={{ paddingInlineStart: `${getTreeIndentPx(depth)}px` }}
                    className={cn(
                        'flex h-8 w-full min-w-0 items-center gap-1.5 pe-2 text-start text-xs leading-none transition-colors focus-visible:-outline-offset-1',
                        isActive
                            ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent/70 data-[state=open]:bg-sidebar-accent/70',
                        isOver && 'bg-sidebar-accent ring-1 ring-signal ring-inset',
                    )}>
                    <CaretRightIcon
                        aria-hidden='true'
                        className={cn('size-3 shrink-0 transition-transform duration-150', isExpanded && 'rotate-90')}
                    />
                    {isExpanded ? (
                        <FolderOpenIcon aria-hidden='true' weight='duotone' className='size-4 shrink-0' />
                    ) : (
                        <FolderIcon aria-hidden='true' weight='duotone' className='size-4 shrink-0' />
                    )}
                    <span className='truncate leading-normal'>{folder.name}</span>
                </button>
            </FileContextMenu>
            {isExpanded && (
                <>
                    {childFolders.map((child) => (
                        <TreeNode key={child.id} userId={userId} folder={child} depth={depth + 1} />
                    ))}
                    {(childAssets?.data ?? []).map((asset) => (
                        <TreeFileNode key={asset.id} asset={asset} depth={depth + 1} />
                    ))}
                </>
            )}
        </div>
    )
}

export { TreeNode }
