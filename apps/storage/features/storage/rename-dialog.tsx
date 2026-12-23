'use client'

import { type FC, useRef } from 'react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { getItemName } from '@entities/drive/util'
import { useRenameFolder, useUpdateAsset } from '@entities/drive/query'
import { useT } from '@shared/provider/i18n-provider'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { useStorageStore } from '@shared/store/storage-store'
import { RenameForm } from '@/features/storage/rename-form'

type RenameDialogProps = {
    userId: string
}

const RenameDialog: FC<RenameDialogProps> = ({ userId }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const { renameTarget, setRenameTarget } = useStorageStore()
    const { t } = useT()
    const renameFolderMutation = useRenameFolder(userId)
    const updateAssetMutation = useUpdateAsset(userId)

    const isPending = renameFolderMutation.isPending || updateAssetMutation.isPending

    const handleSave = (newName: string) => {
        if (!renameTarget) return
        if (renameTarget.kind === 'folder') renameFolderMutation.mutate({ folderId: renameTarget.data.id, input: { name: newName } })
        else updateAssetMutation.mutate({ assetId: renameTarget.data.id, input: { originalName: newName } })
        setRenameTarget(null)
    }

    const itemName = renameTarget ? getItemName(renameTarget) : ''
    const itemId = renameTarget ? String(renameTarget.data.id) : ''

    return (
        <Dialog open={renameTarget !== null} onOpenChange={(open) => !open && setRenameTarget(null)}>
            <DialogContent
                hasCloseButton={false}
                onOpenAutoFocus={(event) => {
                    event.preventDefault()
                    inputRef.current?.focus()
                }}>
                <DialogHeader className='h-sub-bar flex-row items-center justify-between gap-2 py-0 ps-4 pe-0'>
                    <DialogTitle className='min-w-0 truncate'>{t.renameTitle}</DialogTitle>
                    <DialogDescription className='sr-only'>{t.newName}</DialogDescription>
                    <DialogClose asChild>
                        <CloseBarButton label={t.close} />
                    </DialogClose>
                </DialogHeader>
                {renameTarget && (
                    <RenameForm
                        key={itemId}
                        initialName={itemName}
                        inputRef={inputRef}
                        onSave={handleSave}
                        onCancel={() => setRenameTarget(null)}
                        isPending={isPending}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}

export { RenameDialog }
