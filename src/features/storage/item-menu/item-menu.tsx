'use client'

import { Download, Eye, FolderInput, NotebookPen, Pencil, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ComponentProps, FC, ReactElement } from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'

type ItemMenuProps = Pick<ComponentProps<typeof ContextMenu>, 'onOpenChange'> &
    Pick<ComponentProps<typeof ContextMenuContent>, 'onCloseAutoFocus'> & {
        children: ReactElement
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

    return (
        <ContextMenu onOpenChange={onOpenChange}>
            <ContextMenuTrigger asChild className='select-none'>
                {children}
            </ContextMenuTrigger>
            <ContextMenuContent onCloseAutoFocus={onCloseAutoFocus}>
                {onRename ? (
                    <ContextMenuItem onSelect={onRename}>
                        <Pencil aria-hidden='true' />
                        {t('rename')}
                    </ContextMenuItem>
                ) : null}
                {onDownload ? (
                    <ContextMenuItem onSelect={onDownload}>
                        <Download aria-hidden='true' />
                        {t('download')}
                    </ContextMenuItem>
                ) : null}
                {onPreview ? (
                    <ContextMenuItem onSelect={onPreview}>
                        <Eye aria-hidden='true' />
                        {t('preview')}
                    </ContextMenuItem>
                ) : null}
                <ContextMenuItem onSelect={onMove}>
                    <FolderInput aria-hidden='true' />
                    {t('move')}
                </ContextMenuItem>
                {onSendToMemo ? (
                    <ContextMenuItem onSelect={onSendToMemo}>
                        <NotebookPen aria-hidden='true' />
                        {t('sendToMemo')}
                    </ContextMenuItem>
                ) : null}
                <ContextMenuSeparator />
                <ContextMenuItem className={DESTRUCTIVE_MENU_ITEM_CLASS} onSelect={onDelete}>
                    <Trash2 aria-hidden='true' />
                    {t('delete')}
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
    )
}
