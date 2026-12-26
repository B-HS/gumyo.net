'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { FolderNoteForm } from '@features/rbms/folder/folder-note-form'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type FolderNoteDialogProps = {
    open: boolean
    chartTitle: string
    initialNote: string
    onSubmit: (note: string) => void
    onOpenChange: (open: boolean) => void
}

export const FolderNoteDialog: FC<FolderNoteDialogProps> = ({ chartTitle, initialNote, onSubmit, onOpenChange, open }) => {
    const noteRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('pages.folder.note')

    return (
        <SubmitDialog
            slot='folder-note-dialog'
            open={open}
            title={t('title')}
            description={chartTitle}
            initialFocusRef={noteRef}
            onOpenChange={onOpenChange}>
            {() => <FolderNoteForm noteRef={noteRef} initialNote={initialNote} onSubmit={onSubmit} />}
        </SubmitDialog>
    )
}
