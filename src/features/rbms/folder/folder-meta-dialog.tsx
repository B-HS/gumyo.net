'use client'

import { type FC, useRef } from 'react'
import type { FolderMetaInput } from '@entities/rbms/folder/folder.schema'
import { FolderMetaForm } from '@features/rbms/folder/folder-meta-form'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type FolderMetaDialogProps = {
    open: boolean
    title: string
    description?: string
    submitLabel: string
    initialValue: FolderMetaInput
    serverError?: string
    onSubmit: (value: FolderMetaInput) => Promise<boolean>
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus?: (event: Event) => void
}

/** Asks for the name and the description of a folder. `onSubmit` resolves to `true` when the dialog may close. A failure is shown as `serverError`. */
export const FolderMetaDialog: FC<FolderMetaDialogProps> = ({ submitLabel, initialValue, serverError, onSubmit, ...dialogProps }) => {
    const nameRef = useRef<HTMLInputElement>(null)

    return (
        <SubmitDialog slot='folder-meta-dialog' initialFocusRef={nameRef} {...dialogProps}>
            {({ isPending, submit }) => (
                <FolderMetaForm
                    nameRef={nameRef}
                    initialValue={initialValue}
                    submitLabel={submitLabel}
                    isPending={isPending}
                    serverError={serverError}
                    onSubmit={(value) => submit(onSubmit(value))}
                />
            )}
        </SubmitDialog>
    )
}
