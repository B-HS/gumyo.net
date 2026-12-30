'use client'

import { Download, Eye, FolderInput, NotebookPen, Pencil, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ActionContextMenu, type ActionContextMenuItem, type ActionContextMenuProps } from '@shared/ui/action-context-menu'

type ItemMenuProps = Pick<ActionContextMenuProps, 'children' | 'onOpenChange' | 'onCloseAutoFocus'> & {
    onRename?: () => void
    onDownload?: () => void
    onPreview?: () => void
    onSendToMemo?: () => void
    onMove: () => void
    onDelete: () => void
}

/** Adds the menu of a right press or a long press to a file or a folder. An action without its function is left out. */
export const ItemMenu: FC<ItemMenuProps> = ({
    children,
    onRename,
    onDownload,
    onPreview,
    onSendToMemo,
    onMove,
    onDelete,
    onOpenChange,
    onCloseAutoFocus,
}) => {
    const t = useTranslations()

    const items: readonly ActionContextMenuItem[] = [
        ...(onRename ? [{ key: 'rename', label: t('rename'), icon: <Pencil aria-hidden='true' />, onSelect: onRename }] : []),
        ...(onDownload ? [{ key: 'download', label: t('download'), icon: <Download aria-hidden='true' />, onSelect: onDownload }] : []),
        ...(onPreview ? [{ key: 'preview', label: t('preview'), icon: <Eye aria-hidden='true' />, onSelect: onPreview }] : []),
        { key: 'move', label: t('move'), icon: <FolderInput aria-hidden='true' />, onSelect: onMove },
        ...(onSendToMemo ? [{ key: 'send-to-memo', label: t('sendToMemo'), icon: <NotebookPen aria-hidden='true' />, onSelect: onSendToMemo }] : []),
        { key: 'delete', label: t('delete'), icon: <Trash2 aria-hidden='true' />, isDestructive: true, onSelect: onDelete },
    ]

    return (
        <ActionContextMenu modal items={items} triggerClassName='select-none' onOpenChange={onOpenChange} onCloseAutoFocus={onCloseAutoFocus}>
            {children}
        </ActionContextMenu>
    )
}
