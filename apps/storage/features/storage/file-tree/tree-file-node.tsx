'use client'

import type { FC } from 'react'
import type { DriveAsset, DriveItem } from '@entities/drive/type'
import { getFileIcon } from '@shared/util/file-icon-map'
import { cn } from '@shared/util/utils'
import { useStorageStore } from '@shared/store/storage-store'
import { FileContextMenu } from '@/features/storage/file-context-menu'
import { getTreeIndentPx, TREE_FILE_EXTRA_INDENT_PX } from '@/features/storage/file-tree/tree-indent'

type TreeFileNodeProps = {
    asset: DriveAsset
    depth: number
}

const TreeFileNode: FC<TreeFileNodeProps> = ({ asset, depth }) => {
    const { select, setDetailItem } = useStorageStore()
    const id = String(asset.id)
    const isAssetSelected = useStorageStore((state) => state.selectedIds.has(id))
    const { icon: FileIconComp } = getFileIcon(asset.originalName)
    const assetItem: DriveItem = { kind: 'asset', data: asset }

    const handleClick = () => {
        select(id)
        setDetailItem(assetItem)
    }

    return (
        <FileContextMenu item={assetItem}>
            <button
                type='button'
                onClick={handleClick}
                aria-pressed={isAssetSelected}
                data-selected={isAssetSelected}
                style={{ paddingInlineStart: `${getTreeIndentPx(depth) + TREE_FILE_EXTRA_INDENT_PX}px` }}
                className={cn(
                    'flex h-8 w-full min-w-0 items-center gap-1.5 pe-2 text-start text-xs leading-none transition-colors focus-visible:-outline-offset-1',
                    isAssetSelected
                        ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground hover:bg-sidebar-accent/70 data-[state=open]:bg-sidebar-accent/70',
                )}>
                <FileIconComp aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                <span className='truncate leading-normal'>{asset.originalName}</span>
            </button>
        </FileContextMenu>
    )
}

export { TreeFileNode }
