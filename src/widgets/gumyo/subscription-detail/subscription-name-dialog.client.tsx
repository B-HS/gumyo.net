'use client'

import { type FC, useState } from 'react'
import { subscriptionNameSchema } from '@entities/gumyo/own-calendar/own-calendar.api'
import { NameDialog, type NameDialogProps } from '@features/name-dialog/name-dialog'

type SubscriptionNameDialogProps = Pick<NameDialogProps, 'open' | 'title' | 'description' | 'initialName' | 'submitLabel' | 'onOpenChange'> & {
    /** Tells its own failure. A rejection keeps the dialog open with the input. */
    onSave: (name: string) => Promise<unknown>
}

export const SubscriptionNameDialog: FC<SubscriptionNameDialogProps> = ({ initialName, onSave, ...dialogProps }) => {
    const [error, setError] = useState<string>()

    const handleSubmit = async (name: string) => {
        if (name === initialName) return true

        const parsed = subscriptionNameSchema.safeParse(name)
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message)
            return false
        }

        return onSave(parsed.data).then(
            () => true,
            () => false,
        )
    }

    return (
        <NameDialog
            {...dialogProps}
            label='이름'
            initialName={initialName}
            shouldSelectText={initialName !== undefined}
            error={error}
            cancelLabel='취소'
            onSubmit={handleSubmit}
            onNameChange={() => setError(undefined)}
        />
    )
}
