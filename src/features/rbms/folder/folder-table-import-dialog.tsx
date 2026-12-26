'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { FolderTableImportForm, type FolderTableImportFormProps } from '@features/rbms/folder/folder-table-import-form'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type FolderTableImportDialogProps = Omit<FolderTableImportFormProps, 'loadingFocusRef'> & {
    open: boolean
    onOpenChange: (open: boolean) => void
}

/** Adds the charts of whole levels of a table to the folder. Every opening starts without a selection. */
export const FolderTableImportDialog: FC<FolderTableImportDialogProps> = ({ open, onOpenChange, ...formProps }) => {
    const initialFocusRef = useRef<HTMLDivElement>(null)
    const t = useTranslations('pages.folder.tableImport')

    return (
        <SubmitDialog
            slot='folder-table-import-dialog'
            open={open}
            title={t('title')}
            description={t('description')}
            initialFocusRef={initialFocusRef}
            onOpenChange={onOpenChange}>
            {() => <FolderTableImportForm {...formProps} loadingFocusRef={initialFocusRef} />}
        </SubmitDialog>
    )
}
