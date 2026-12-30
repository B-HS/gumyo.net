'use client'

import { type FC, useState } from 'react'
import { useStorageStore } from '@features/storage/store/storage-store'
import { CreateFolderDialog } from '@widgets/storage/item-dialogs/create-folder-dialog.client'
import { DeleteDialog } from '@widgets/storage/item-dialogs/delete-dialog.client'
import { MemoDialog } from '@widgets/storage/item-dialogs/memo-dialog.client'
import { MoveDialog } from '@widgets/storage/item-dialogs/move-dialog.client'
import { RenameDialog } from '@widgets/storage/item-dialogs/rename-dialog.client'

type ItemDialogsProps = { userId: string }

/** Draws the dialog that the store asks for. The last one stays while it closes, so its text does not disappear first. */
export const ItemDialogs: FC<ItemDialogsProps> = ({ userId }) => {
    const openedDialog = useStorageStore((state) => state.dialog)
    const closeDialog = useStorageStore((state) => state.closeDialog)
    const [lastDialog, setLastDialog] = useState(openedDialog)

    if (openedDialog !== null && openedDialog !== lastDialog) setLastDialog(openedDialog)

    const dialog = openedDialog ?? lastDialog
    const props = { userId, open: openedDialog !== null, onOpenChange: (isOpen: boolean) => !isOpen && closeDialog() }

    if (dialog?.kind === 'create-folder') return <CreateFolderDialog {...props} dialog={dialog} />
    if (dialog?.kind === 'rename') return <RenameDialog {...props} dialog={dialog} />
    if (dialog?.kind === 'move') return <MoveDialog {...props} dialog={dialog} />
    if (dialog?.kind === 'delete') return <DeleteDialog {...props} dialog={dialog} />
    if (dialog?.kind === 'memo') return <MemoDialog {...props} dialog={dialog} />
    return null
}
