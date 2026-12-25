'use client'

import { flushSync } from 'react-dom'
import { getItemId } from '@entities/drive/drive.util'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useFolderContent } from '@widgets/storage/workspace-data/use-folder-content'

type WorkspaceShortcutsOptions = { userId: string; readIsDragging: () => boolean }

/** Keys that work on the selection. They do nothing during a drag and while a dialog or a menu is open. */
export const useWorkspaceShortcuts = ({ userId, readIsDragging }: WorkspaceShortcutsOptions) => {
    const { folderId, items, isRefreshing } = useFolderContent(userId)
    const openDialog = useStorageStore((state) => state.openDialog)
    const updateFolderView = useStorageStore((state) => state.updateFolderView)

    const readView = () => selectFolderView(folderId)(useStorageStore.getState())

    const handleDelete = () => {
        const { selectedItems } = readView()
        if (selectedItems.length > 0) openDialog({ kind: 'delete', items: selectedItems })
    }

    const handleRename = () => {
        const { selectedItems } = readView()
        if (selectedItems.length === 1) openDialog({ kind: 'rename', item: selectedItems[0] })
    }

    const handleSelectAll = () => {
        if (!isRefreshing) updateFolderView(folderId, { selectedItems: items })
    }

    const handleClear = () => {
        const { selectedItems, detailItem } = readView()
        const lastItem = detailItem ?? selectedItems[0]
        if (lastItem === undefined) return

        const hadFocus = document.activeElement !== document.body
        flushSync(() => updateFolderView(folderId, { selectedItems: [], detailItem: null }))
        if (!hadFocus || document.activeElement !== document.body) return

        const itemId = getItemId(lastItem)
        if (!focusDriveItem(itemId)) focusDriveItem(itemId, 'tree')
    }

    const createShortcut = (key: string, onTrigger: () => void) => ({
        key,
        isIgnoredInOverlay: true,
        onTrigger: () => {
            if (!readIsDragging() && useStorageStore.getState().dialog === null) onTrigger()
        },
    })

    useKeyboardShortcut([
        createShortcut('Delete', handleDelete),
        createShortcut('Backspace', handleDelete),
        createShortcut('F2', handleRename),
        { ...createShortcut('a', handleSelectAll), hasModifier: true },
        createShortcut('Escape', handleClear),
    ])
}
