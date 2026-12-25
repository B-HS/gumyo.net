'use client'

import type { FC, ReactElement, ReactNode } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import type { DriveAsset, DriveItem } from '@entities/drive/drive.type'
import { ItemIcon } from '@features/storage/file-thumbnail/item-icon'
import { getFileIndentPx } from '@features/storage/folder-tree/tree-indent'

export type FolderTreeFileRowProps = {
    asset: DriveAsset
    depth: number
    isSelected: boolean
    renderMenu: (item: DriveItem, trigger: ReactElement) => ReactNode
    onSelect: (item: DriveItem) => void
}

export const FolderTreeFileRow: FC<FolderTreeFileRowProps> = ({ asset, depth, isSelected, renderMenu, onSelect }) => {
    const item: DriveItem = { kind: 'asset', data: asset }

    return renderMenu(
        item,
        <SidebarNavItem
            asChild
            icon={<ItemIcon item={item} className='text-muted-foreground' />}
            style={{ paddingInlineStart: `${getFileIndentPx(depth)}px` }}
            className={cn(
                'w-full min-w-0 gap-1.5 pe-2 text-start data-[state=open]:bg-sidebar-accent/70',
                isSelected ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'font-normal',
            )}>
            <button
                type='button'
                aria-pressed={isSelected}
                data-drive-place='tree'
                data-drive-item-id={String(asset.id)}
                onClick={() => onSelect(item)}>
                {asset.originalName}
            </button>
        </SidebarNavItem>,
    )
}
