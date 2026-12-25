'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { sumFolderContents } from '@entities/drive/drive.folder'
import { useFolderTree } from '@entities/drive/drive.query'
import { getItemId, getItemName, toDriveSelection } from '@entities/drive/drive.util'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { useDeleteItems } from '@widgets/storage/item-actions/use-delete-items'
import type { ItemDialogProps } from '@widgets/storage/item-dialogs/item-dialogs.type'
import { returnFocus } from '@widgets/storage/item-dialogs/return-focus'

export const DeleteDialog: FC<ItemDialogProps<'delete'>> = ({ userId, open, dialog: { items, place }, onOpenChange }) => {
    const isConfirmedRef = useRef(false)
    const t = useTranslations()
    const { data: folders = [] } = useFolderTree(userId)
    const deleteItems = useDeleteItems(userId)

    const [item] = items
    const { folderIds } = toDriveSelection(items)
    const { assetCount } = sumFolderContents(folders, folderIds)

    const getTexts = () => {
        if (items.length > 1)
            return {
                title: t('deleteItemsTitle'),
                description: t('deleteItemsDescription', {
                    count: items.length,
                    folders: assetCount > 0 ? folderIds.length : 0,
                    files: assetCount,
                }),
            }
        if (item.kind === 'folder')
            return { title: t('deleteFolderTitle'), description: t('deleteFolderDescription', { name: item.data.name, count: assetCount }) }
        return { title: t('deleteConfirmTitle'), description: t('deleteFileDescription', { name: getItemName(item) }) }
    }

    const handleConfirm = () => {
        isConfirmedRef.current = true
        void deleteItems(items)
    }

    const handleCloseAutoFocus = (event: Event) => {
        returnFocus(event, { itemId: getItemId(item), place, isItemGone: isConfirmedRef.current })
        isConfirmedRef.current = false
    }

    return (
        <ConfirmDialog
            {...getTexts()}
            open={open}
            cancelLabel={t('ui.cancel')}
            confirmLabel={t('delete')}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={handleCloseAutoFocus}
        />
    )
}
