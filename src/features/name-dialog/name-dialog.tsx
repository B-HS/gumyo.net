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
    error?: string
    /** Lets an empty name through, which `onSubmit` receives as `''`. For a name that can be taken away. */
    isEmptyAllowed?: boolean
    shouldSelectText?: boolean
    submitLabel: string
    cancelLabel: string
    busyLabel?: string
    onSubmit: (name: string) => Promise<boolean>
    onNameChange?: () => void
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus?: (event: Event) => void
}

/**
 * Asks for one name. `onSubmit` receives it without surrounding spaces and resolves to `true` when the dialog may close.
 * `error` is shown below the input. Clear it in `onNameChange`, which runs on every edit.
 */
export const NameDialog: FC<NameDialogProps> = ({
    open,
    title,
    description,
    shouldSelectText,
    onSubmit,
    onOpenChange,
    onCloseAutoFocus,
    ...formProps
}) => {
    const inputRef = useRef<HTMLInputElement>(null)

    return (
        <SubmitDialog
            slot='name-dialog'
            open={open}
            title={title}
            description={description}
            initialFocusRef={inputRef}
            shouldSelectText={shouldSelectText}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={onCloseAutoFocus}>
            {({ isPending, submit }) => (
                <NameForm {...formProps} inputRef={inputRef} isPending={isPending} onSubmit={(name) => submit(onSubmit(name))} />
            )}
        </SubmitDialog>
    )
}
