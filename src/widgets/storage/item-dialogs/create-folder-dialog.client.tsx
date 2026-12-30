'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useCreateFolder } from '@entities/drive/drive.query'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { useStorageStore } from '@features/storage/store/storage-store'
import type { ItemDialogProps } from '@widgets/storage/item-dialogs/item-dialogs.type'
import { returnFocus } from '@widgets/storage/item-dialogs/return-focus'
import { useNameError } from '@widgets/storage/item-dialogs/use-name-error'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'

export const CreateFolderDialog: FC<ItemDialogProps<'create-folder'>> = ({ userId, open, dialog: { parentId, place }, onOpenChange }) => {
    const t = useTranslations()
    const createFolder = useCreateFolder(useDriveContext(userId))
    const setFolderExpanded = useStorageStore((state) => state.setFolderExpanded)
    const { nameError, checkName, clearNameError } = useNameError()

    const handleSubmit = async (name: string) => {
        if (!checkName(name)) return false

        try {
            await createFolder.mutateAsync({ name, parentId })
        } catch {
            return false
        }

        if (parentId !== null) setFolderExpanded(parentId, true)
        return true
    }

    return (
        <NameDialog
            open={open}
            title={t('newFolderTitle')}
            label={t('folderName')}
            placeholder={t('newFolder')}
            error={nameError}
            submitLabel={t('ui.save')}
            cancelLabel={t('ui.cancel')}
            busyLabel={t('savePending')}
            onSubmit={handleSubmit}
            onNameChange={clearNameError}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={(event) => returnFocus(event, { place })}
        />
    )
}
