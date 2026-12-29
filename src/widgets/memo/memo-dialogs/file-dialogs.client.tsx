'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoFile } from '@entities/memo/file/file.schema'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { FILE_NAME_MAX_LENGTH } from '@shared/memo/constants/site'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type FileDialogProps = { file: MemoFile; onOpenChange: (isOpen: boolean) => void }

export const RenameFileDialog: FC<FileDialogProps> = ({ file, onOpenChange }) => {
    const t = useTranslations('memo')
    const { rename } = useFileActions()

    return (
        <NameDialog
            open
            title={t('rename')}
            label={t('fileName')}
            initialName={file.name}
            maxLength={FILE_NAME_MAX_LENGTH}
            submitLabel={t('renameSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={(name) => rename(file.id, name)}
            onOpenChange={onOpenChange}
        />
    )
}

export const RemoveFileDialog: FC<FileDialogProps> = ({ file, onOpenChange }) => {
    const t = useTranslations('memo')
    const { removeEverywhere } = useFileActions()

    return (
        <ConfirmDialog
            open
            title={t('fileRemoveTitle', { name: file.name })}
            description={t('fileRemoveDescription', { count: file.pageIds.length })}
            cancelLabel={t('cancel')}
            confirmLabel={t('purge')}
            onConfirm={() => removeEverywhere(file.id)}
            onOpenChange={onOpenChange}
        />
    )
}
