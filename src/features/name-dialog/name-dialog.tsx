'use client'

import { type FC, useRef } from 'react'
import { NameForm } from '@features/name-dialog/name-form'
import { SubmitDialog } from '@shared/ui/submit-dialog'

export type NameDialogProps = {
    open: boolean
    title: string
    description?: string
    label: string
    initialName?: string
    placeholder?: string
    maxLength?: number
    submitLabel: string
    cancelLabel: string
    busyLabel?: string
    onSubmit: (name: string) => Promise<boolean>
    onOpenChange: (open: boolean) => void
}

/**
 * Asks for one name. `onSubmit` receives it without surrounding spaces and resolves to `true` when the dialog may close.
 */
export const NameDialog: FC<NameDialogProps> = ({ open, title, description, onSubmit, onOpenChange, ...formProps }) => {
    const inputRef = useRef<HTMLInputElement>(null)

    return (
        <SubmitDialog slot='name-dialog' open={open} title={title} description={description} initialFocusRef={inputRef} onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <NameForm {...formProps} inputRef={inputRef} isPending={isPending} onSubmit={(name) => submit(onSubmit(name))} />
            )}
        </SubmitDialog>
    )
}
