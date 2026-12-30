'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useRenameFolder, useUpdateAsset } from '@entities/drive/drive.query'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId, getItemName } from '@entities/drive/drive.util'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { useStorageStore } from '@features/storage/store/storage-store'
import type { ItemDialogProps } from '@widgets/storage/item-dialogs/item-dialogs.type'
import { returnFocus } from '@widgets/storage/item-dialogs/return-focus'
import { useNameError } from '@widgets/storage/item-dialogs/use-name-error'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'

export const RenameDialog: FC<ItemDialogProps<'rename'>> = ({ userId, open, dialog: { item, place }, onOpenChange }) => {
    const t = useTranslations()
    const context = useDriveContext(userId)
    const renameFolder = useRenameFolder(context)
    const updateAsset = useUpdateAsset(context)
    const replaceItem = useStorageStore((state) => state.replaceItem)
    const { nameError, checkName, clearNameError } = useNameError()

    const rename = async (name: string): Promise<DriveItem> =>
        item.kind === 'folder'
            ? { kind: 'folder', data: await renameFolder.mutateAsync({ folderId: item.data.id, input: { name } }) }
            : { kind: 'asset', data: await updateAsset.mutateAsync({ assetId: item.data.id, input: { originalName: name } }) }

    const handleSubmit = async (name: string) => {
        if (!checkName(name)) return false

        try {
            replaceItem(await rename(name))
            return true
        } catch {
            return false
        }
    }

    return (
        <NameDialog
            open={open}
            title={t('renameTitle')}
            label={t('newName')}
            initialName={getItemName(item)}
            shouldSelectText
            error={nameError}
            submitLabel={t('ui.save')}
            cancelLabel={t('ui.cancel')}
            busyLabel={t('savePending')}
            onSubmit={handleSubmit}
            onNameChange={clearNameError}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={(event) => returnFocus(event, { itemId: getItemId(item), place })}
        />
    )
}
