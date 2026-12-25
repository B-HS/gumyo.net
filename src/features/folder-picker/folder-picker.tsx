'use client'

import { type FC, type ReactNode, useRef } from 'react'
import { FolderPickerForm, type FolderPickerFormProps } from '@features/folder-picker/folder-picker-form'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type FolderPickerItem = FolderPickerFormProps['items'][number]

export type FolderPickerProps = {
    open: boolean
    title: string
    description?: string
    items: readonly FolderPickerItem[]
    status?: ReactNode
    listLabel: string
    emptyLabel: string
    submitLabel: string
    cancelLabel: string
    busyLabel?: string
    onSubmit: (folderId: string | null) => Promise<boolean>
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus?: (event: Event) => void
}

/**
 * Picks the folder to move something into. The item with the `null` id is the top level. Nothing is picked at first.
 * `items` is the whole tree in display order. `status` replaces the list while it is set: `FolderPickerSkeleton` for the first load, `LoadError` for a failed one.
 * `onSubmit` resolves to `true` when the dialog may close. Otherwise it stays open with the same folder picked.
 */
export const FolderPicker: FC<FolderPickerProps> = ({ open, title, description, onSubmit, onOpenChange, onCloseAutoFocus, ...formProps }) => {
    const listRef = useRef<HTMLUListElement>(null)

    return (
        <SubmitDialog
            slot='folder-picker'
            open={open}
            title={title}
            description={description}
            initialFocusRef={listRef}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={onCloseAutoFocus}>
            {({ isPending, submit }) => (
                <FolderPickerForm {...formProps} listRef={listRef} isPending={isPending} onSubmit={(folderId) => submit(onSubmit(folderId))} />
            )}
        </SubmitDialog>
    )
}
