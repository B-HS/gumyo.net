'use client'

import { type FC, useRef } from 'react'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { MailConnectionForm, type MailConnectionFormProps } from '@widgets/gumyo/mail-account-detail/mail-connection-form.client'

export type MailConnectionDialogProps = Pick<MailConnectionFormProps, 'accountId' | 'provider' | 'target'> & {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSaved: () => void
}

/** Changes the password and the servers of an own account. What was typed is gone once the dialog has closed. */
export const MailConnectionDialog: FC<MailConnectionDialogProps> = ({ open, onOpenChange, onSaved, ...form }) => {
    const initialFocusRef = useRef<HTMLElement>(null)

    const notifySaved = async (request: Promise<boolean>) => {
        const isSaved = await request
        if (isSaved) onSaved()
        return isSaved
    }

    return (
        <SubmitDialog
            slot='mail-connection-dialog'
            open={open}
            title='연결 정보 바꾸기'
            description={form.target.email}
            initialFocusRef={initialFocusRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <MailConnectionForm {...form} isPending={isPending} onSubmit={(request) => submit(notifySaved(request))} />}
        </SubmitDialog>
    )
}
