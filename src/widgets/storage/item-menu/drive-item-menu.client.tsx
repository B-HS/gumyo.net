'use client'

import { type FC, type ReactElement, useState } from 'react'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId, isImageAsset } from '@entities/drive/drive.util'
import { useCanUseMemo } from '@features/memo-clip/use-can-use-memo'
import { ItemMenu } from '@features/storage/item-menu/item-menu'
import { type DrivePlace, selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { useDownloadItems } from '@widgets/storage/workspace-data/use-download-items'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'

type DriveItemMenuProps = { userId: string; item: DriveItem; place?: DrivePlace; children: ReactElement }

/**
 * Opens the menu of a file or a folder. On a selected item of the content it acts on the whole selection, and on another one it selects that item first.
 * In the tree it acts on the pressed row only and leaves the selection alone, because the row can be in another folder.
 */
export const DriveItemMenu: FC<DriveItemMenuProps> = ({ userId, item, place = 'content', children }) => {
    const [selectedTargets, setSelectedTargets] = useState<readonly DriveItem[]>([])
    const { folderId } = useFolderNavigation()
    const downloadItems = useDownloadItems(userId)
    const openDialog = useStorageStore((state) => state.openDialog)
    const updateFolderView = useStorageStore((state) => state.updateFolderView)

    const canUseMemo = useCanUseMemo()

    const targets = selectedTargets.length > 1 ? selectedTargets : [item]
    const [target] = targets
    const isSingle = targets.length === 1

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen || place === 'tree') return

        const { selectedItems } = selectFolderView(folderId)(useStorageStore.getState())
        const isSelected = selectedItems.some((selected) => selected.kind === item.kind && getItemId(selected) === getItemId(item))
        setSelectedTargets(isSelected ? selectedItems : [])
        if (!isSelected) updateFolderView(folderId, { selectedItems: [item] })
    }

    const handleCloseAutoFocus = (event: Event) => {
        if (useStorageStore.getState().dialog !== null) event.preventDefault()
    }

    return (
        <ItemMenu
            onOpenChange={handleOpenChange}
            onCloseAutoFocus={handleCloseAutoFocus}
            onRename={isSingle ? () => openDialog({ kind: 'rename', item: target, place }) : undefined}
            onDownload={targets.some(({ kind }) => kind === 'asset') ? () => void downloadItems(targets) : undefined}
            onPreview={
                isSingle && target.kind === 'asset' && isImageAsset(target)
                    ? () => openDialog({ kind: 'preview', asset: target.data, place })
                    : undefined
            }
            onSendToMemo={
                canUseMemo && isSingle && target.kind === 'asset' ? () => openDialog({ kind: 'memo', asset: target.data, place }) : undefined
            }
            onMove={() => openDialog({ kind: 'move', items: targets, place })}
            onDelete={() => openDialog({ kind: 'delete', items: targets, place })}>
            {children}
        </ItemMenu>
    )
}
