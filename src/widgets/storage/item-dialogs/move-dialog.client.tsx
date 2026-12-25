'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { useFolderTree } from '@entities/drive/drive.query'
import { getItemId, getItemName } from '@entities/drive/drive.util'
import { createFolderPickerItems } from '@features/folder-picker/create-folder-picker-items'
import { FolderPicker } from '@features/folder-picker/folder-picker'
import { FolderPickerSkeleton } from '@features/folder-picker/folder-picker-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { useRelocateItems } from '@widgets/storage/item-actions/use-relocate-items'
import type { ItemDialogProps } from '@widgets/storage/item-dialogs/item-dialogs.type'
import { returnFocus } from '@widgets/storage/item-dialogs/return-focus'

export const MoveDialog: FC<ItemDialogProps<'move'>> = ({ userId, open, dialog: { items, place }, onOpenChange }) => {
    const isMovedRef = useRef(false)
    const t = useTranslations()
    const treeQuery = useFolderTree(userId)
    const relocateItems = useRelocateItems(userId)

    const [item] = items

    const getStatus = () => {
        if (treeQuery.isLoadingError)
            return (
                <LoadError
                    title={t('loadError')}
                    description={t('loadErrorDescription')}
                    retryLabel={t('retry')}
                    busyLabel={t('ui.loading')}
                    onRetry={() => treeQuery.refetch()}
                />
            )
        return treeQuery.isPending ? <FolderPickerSkeleton label={t('ui.loading')} /> : undefined
    }

    const handleSubmit = async (folderId: string | null) => {
        isMovedRef.current = await relocateItems(items, folderId)
        return isMovedRef.current
    }

    const handleCloseAutoFocus = (event: Event) => {
        returnFocus(event, { itemId: getItemId(item), place, isItemGone: isMovedRef.current })
        isMovedRef.current = false
    }

    return (
        <FolderPicker
            open={open}
            title={t('moveTitle')}
            description={t('moveDescription', { count: items.length, name: getItemName(item) })}
            items={createFolderPickerItems(treeQuery.data ?? [], { rootName: t('ui.home'), movedItems: items })}
            status={getStatus()}
            listLabel={t('moveFolderList')}
            emptyLabel={t('moveFolderEmpty')}
            submitLabel={t('move')}
            cancelLabel={t('ui.cancel')}
            busyLabel={t('movePending')}
            onSubmit={handleSubmit}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={handleCloseAutoFocus}
        />
    )
}
