'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MailboxAccountChanges } from '@entities/mailbox/mailbox-connection.schema'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { DialogCloseButton } from '@features/mail/account-form/dialog-close-button'
import { AccountEditForm } from '@widgets/mail/account-settings/account-edit-form.client'

type AccountEditDialogProps = {
    account: MailboxAccount | null
    onClose: () => void
    onUpdate: (accountId: number, changes: MailboxAccountChanges) => void
    isUpdatePending: boolean
}

export const AccountEditDialog: FC<AccountEditDialogProps> = ({ account, onClose, onUpdate, isUpdatePending }) => {
    const t = useTranslations('settings')

    return (
        <Dialog open={account !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent hasCloseButton={false}>
                <DialogHeader className='pe-11'>
                    <DialogTitle>{t('editAccount')}</DialogTitle>
                    <DialogDescription>{t('editAccountDesc')}</DialogDescription>
                </DialogHeader>
                {account ? (
                    <AccountEditForm
                        key={account.id}
                        account={account}
                        onSubmit={(changes) => onUpdate(account.id, changes)}
                        isSubmitting={isUpdatePending}
                    />
                ) : null}
                <DialogCloseButton />
            </DialogContent>
        </Dialog>
    )
}
